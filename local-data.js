/* Small local-only IndexedDB and image helpers shared by wardrobe and fridge. */
(() => {
  const DATABASE = 'xqtalento-local-tools';
  const STORES = ['wardrobe', 'fridge', 'shopping', 'settings'];

  function openDatabase() {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(DATABASE, 1);
      request.onupgradeneeded = () => {
        const db = request.result;
        for (const name of STORES) {
          if (!db.objectStoreNames.contains(name)) db.createObjectStore(name, { keyPath: 'id', autoIncrement: true });
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error || new Error('无法打开本地数据库'));
    });
  }

  async function requestStore(name, mode, action) {
    const db = await openDatabase();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(name, mode);
      const store = transaction.objectStore(name);
      let request;
      try { request = action(store); }
      catch (error) { db.close(); reject(error); return; }
      transaction.oncomplete = () => { db.close(); resolve(request ? request.result : undefined); };
      transaction.onerror = () => { db.close(); reject(transaction.error || new Error('本地数据操作失败')); };
      transaction.onabort = () => { db.close(); reject(transaction.error || new Error('本地数据操作已取消')); };
    });
  }

  const db = Object.freeze({
    all: (name) => requestStore(name, 'readonly', (store) => store.getAll()),
    get: (name, id) => requestStore(name, 'readonly', (store) => store.get(id)),
    add: (name, value) => requestStore(name, 'readwrite', (store) => store.add(value)),
    put: (name, value) => requestStore(name, 'readwrite', (store) => store.put(value)),
    remove: (name, id) => requestStore(name, 'readwrite', (store) => store.delete(id)),
    clear: (name) => requestStore(name, 'readwrite', (store) => store.clear())
  });

  async function compressImage(file, maxEdge = 480) {
    if (!file || !file.type.startsWith('image/')) throw new Error('请选择图片文件');
    const url = URL.createObjectURL(file);
    try {
      const image = new Image();
      await new Promise((resolve, reject) => {
        image.onload = resolve;
        image.onerror = () => reject(new Error('图片无法读取'));
        image.src = url;
      });
      const scale = Math.min(1, maxEdge / Math.max(image.naturalWidth, image.naturalHeight));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
      const context = canvas.getContext('2d', { willReadFrequently: true });
      if (!context) throw new Error('当前浏览器无法压缩图片');
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      const px = context.getImageData(Math.floor(canvas.width / 2), Math.floor(canvas.height / 2), 1, 1).data;
      const color = `#${[px[0], px[1], px[2]].map((value) => value.toString(16).padStart(2, '0')).join('')}`;
      let blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/webp', 0.75));
      if (!blob) blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.75));
      if (!blob) throw new Error('图片压缩失败');
      return { blob, color, width: canvas.width, height: canvas.height };
    } finally { URL.revokeObjectURL(url); }
  }

  function blobToDataUrl(blob) {
    return new Promise((resolve, reject) => {
      if (!blob) { resolve(''); return; }
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(reader.error || new Error('备份图片读取失败'));
      reader.readAsDataURL(blob);
    });
  }

  function dataUrlToBlob(value) {
    if (!value) return null;
    const [metadata, encoded] = value.split(',');
    const match = /^data:([^;]+);base64$/.exec(metadata || '');
    if (!match || !encoded) throw new Error('备份中的图片格式无效');
    const binary = atob(encoded);
    const bytes = new Uint8Array(binary.length);
    for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
    return new Blob([bytes], { type: match[1] });
  }

  function localDateKey(date = new Date()) {
    const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
    return local.toISOString().slice(0, 10);
  }

  window.LocalData = Object.freeze({ db, compressImage, blobToDataUrl, dataUrlToBlob, localDateKey });
})();
