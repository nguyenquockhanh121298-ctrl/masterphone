/* Masterphone: thay phần lưu trữ của Claude bằng máy chủ Vercel (/api/*) */
(function(){
  var TK='mp-admin-token';
  function tok(){try{return localStorage.getItem(TK)||''}catch(e){return''}}
  function api(path,opt){opt=opt||{};opt.headers=Object.assign({'Content-Type':'application/json'},opt.headers||{});var t=tok();if(t)opt.headers['X-Admin-Token']=t;
    return fetch(path,opt).then(function(r){return r.json().catch(function(){return{}}).then(function(j){if(!r.ok){var e=new Error(j.error||('HTTP '+r.status));e.code=r.status===401?'not_writer':'http';throw e}return j})})}

  /* đăng nhập / đăng xuất bằng địa chỉ #dang-nhap và #dang-xuat */
  function authFlow(){
    var h=location.hash,pth=location.pathname.replace(/\/+$/,'').toLowerCase();
    var isOut=h==='#dang-xuat'||pth==='/dang-xuat';
    var isIn=h==='#dang-nhap'||pth==='/dang-nhap'||pth==='/admin'||pth==='/login';
    if(isOut){try{localStorage.removeItem(TK)}catch(e){}location.replace('/');return Promise.resolve(false)}
    if(!isIn){if(pth&&pth!=='/index.html'&&pth!=='/'){history.replaceState(null,'','/'+location.hash)}return Promise.resolve(true)}
    var pw=window.prompt('Mật khẩu chủ cửa hàng:');
    if(!pw){location.replace('/');return Promise.resolve(false)}
    return api('/api/login',{method:'POST',body:JSON.stringify({password:pw})}).then(function(j){
      localStorage.setItem(TK,j.token);
      if(pth&&pth!=='/'){location.replace('/#bang-gia');return false}
      location.replace('/#bang-gia');return true
    }).catch(function(){alert('Sai mật khẩu.');location.replace('/');return false});
  }

  window.addEventListener('hashchange',function(){if(location.hash==='#dang-nhap'||location.hash==='#dang-xuat')location.reload()});

  function extractData(html){var m=html.match(/<script type="application\/json" id="data">([\s\S]*?)<\/script>/);if(!m)throw new Error('no data');return JSON.parse(m[1])}

  function makeDb(){
    var listeners={},cache={};
    function load(c){return api('/api/db?c='+encodeURIComponent(c)).then(function(j){cache[c]=j.items||[];emit(c)})}
    function emit(c){var snap={docs:(cache[c]||[]).map(function(o){return{id:o.id,data:function(){return JSON.parse(JSON.stringify(o))}}}),metadata:{fromCache:false}};(listeners[c]||[]).forEach(function(l){try{l[0](snap)}catch(e){console.error(e)}})}
    function poll(){Object.keys(listeners).forEach(function(c){load(c).catch(function(){})})}
    setInterval(function(){if(document.visibilityState==='visible')poll()},30000);
    document.addEventListener('visibilitychange',function(){if(document.visibilityState==='visible')poll()});
    return{collection:function(c){return{
      onSnapshot:function(ok,err){(listeners[c]=listeners[c]||[]).push([ok,err]);load(c).catch(function(e){err&&err(e)});return function(){}},
      doc:function(id){return{
        set:function(o){return api('/api/db?c='+encodeURIComponent(c)+'&id='+encodeURIComponent(id),{method:'PUT',body:JSON.stringify(o)}).then(function(){var a=(cache[c]||[]).filter(function(x){return x.id!==id});o=JSON.parse(JSON.stringify(o));o.id=id;a.push(o);cache[c]=a;emit(c)})},
        delete:function(){return api('/api/db?c='+encodeURIComponent(c)+'&id='+encodeURIComponent(id),{method:'DELETE'}).then(function(){cache[c]=(cache[c]||[]).filter(function(x){return x.id!==id});emit(c)})}
      }}
    }}}
  }

  var caps={
    user:{canEdit:function(){if(!tok())return Promise.resolve(false);return api('/api/login').then(function(j){return!!j.ok}).catch(function(){return false})}},
    artifact:{publish:function(html){var d=extractData(html);return api('/api/data',{method:'POST',body:JSON.stringify(d)}).then(function(){
      if(d.v!==bootV)setTimeout(function(){location.reload()},1200);return true})}},
    downloads:{save:function(o){var u=URL.createObjectURL(o.data),a=document.createElement('a');a.href=u;a.download=o.filename;document.body.appendChild(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(u)},5000);return Promise.resolve(true)}}
  };
  var bootV=null;
  var dbInst=null;
  window.claude={use:function(n){if(n==='db'){if(!tok())return Promise.resolve(null);dbInst=dbInst||makeDb();return Promise.resolve(dbInst)}return Promise.resolve(caps[n]||null)}};

  function boot(){
    try{bootV=JSON.parse(document.getElementById('data').textContent).v}catch(e){}
    var app=document.getElementById('app');
    var s=document.createElement('script');s.textContent=app.textContent;document.body.appendChild(s);
  }
  authFlow().then(function(go){
    if(!go)return;
    return fetch('/api/data',{cache:'no-store'}).then(function(r){return r.ok?r.json():null}).catch(function(){return null}).then(function(j){
      if(j&&j.data&&j.data.models){var el=document.getElementById('data');el.textContent=JSON.stringify(j.data).replace(/</g,'\\u003c')}
      boot();
    });
  });
})();
