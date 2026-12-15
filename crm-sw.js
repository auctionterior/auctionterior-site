// 고객관리 앱 알림 받는 서비스워커
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('push',e=>{
  let d={};try{d=e.data?e.data.json():{}}catch{d={body:e.data&&e.data.text()}}
  e.waitUntil(self.registration.showNotification(d.title||'📞 새 상담 문의',{body:d.body||'고객관리 앱에서 확인하세요.',icon:'/crm-icon-192.png',badge:'/crm-icon-192.png',tag:d.tag||'inq',renotify:true,requireInteraction:true,vibrate:[300,120,300,120,300],data:{url:d.url||'/crm.html'}}));
});
self.addEventListener('notificationclick',e=>{
  e.notification.close();
  const url=(e.notification.data&&e.notification.data.url)||'/crm.html';
  e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(ws=>{for(const w of ws){if(w.url.includes('/crm')){w.focus();w.navigate&&w.navigate(url);return}}return self.clients.openWindow(url)}));
});
