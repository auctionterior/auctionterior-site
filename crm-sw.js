// 고객관리 앱 알림 받는 서비스워커
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('push',e=>{
  let d={};try{d=e.data?e.data.json():{}}catch{d={body:e.data&&e.data.text()}}
  // 휴대폰 알림 줄은 제목이 2~3글자만 보여서, 제목에는 그림 하나만 두고 전체 문구는 본문 첫 줄에 씀
  const full=String(d.title||'📞 새 상담 문의').trim(),m=full.match(/^(\p{Extended_Pictographic}\uFE0F?)\s*(.*)$/u);
  const title=m?m[1]:'🔔',head=m?m[2]:full,body=[head,d.body||'고객관리 앱에서 확인하세요.'].filter(Boolean).join('\n');
  e.waitUntil(self.registration.showNotification(title,{body,icon:'/crm-icon-192.png',badge:'/crm-badge.png',tag:d.tag||'inq',renotify:true,requireInteraction:true,vibrate:[300,120,300,120,300],data:{url:d.url||'/crm.html'}}));
});
self.addEventListener('notificationclick',e=>{
  e.notification.close();
  const url=(e.notification.data&&e.notification.data.url)||'/crm.html';
  e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(ws=>{for(const w of ws){if(w.url.includes('/crm')){w.focus();w.navigate&&w.navigate(url);return}}return self.clients.openWindow(url)}));
});
