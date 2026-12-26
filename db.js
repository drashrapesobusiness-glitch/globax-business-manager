// Saves all records in IndexedDB, the phone's built-in database.
const DB={
  open:()=>new Promise((ok,no)=>{const r=indexedDB.open('drash',1);
    r.onupgradeneeded=()=>r.result.createObjectStore('s');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)}),
  async load(){const d=await this.open();return new Promise((ok,no)=>{const r=d.transaction('s').objectStore('s').get('data');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)})},
  async save(v){const d=await this.open();return new Promise((ok,no)=>{const t=d.transaction('s','readwrite');t.objectStore('s').put(v,'data');t.oncomplete=ok;t.onabort=()=>no(t.error)})}
};
