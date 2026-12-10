(function () {
  'use strict';
  if (window.ACPrivacy) return;
  var GA='G-452MPHT894';
  var production=/^(www\.)?apocalypsecloset\.com$/.test(location.hostname);
  var debugMode=/(?:^|[?&])ac_ga_debug=1(?:&|$)/.test(location.search);
  var en=document.documentElement.lang.indexOf('en')===0;
  var granted={analytics_storage:'granted',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'};
  window.dataLayer=window.dataLayer||[];
  function raw(){window.dataLayer.push(arguments);}
  window['ga-disable-'+GA]=!production;
  window.gtag=function(){if(arguments[0]==='consent'||production)raw.apply(null,arguments);};
  if(production){
    raw('consent','update',granted);
    if(!window.__acGaConfigured){
      window.__acGaConfigured=true;
      raw('js',new Date());
      var ref='';try{var u=new URL(document.referrer);ref=u.origin+u.pathname;}catch(_){}
      var loc=location.origin+location.pathname;
      try{
        var src=new URLSearchParams(location.search),keep=new URLSearchParams();
        ['utm_source','utm_medium','utm_campaign','utm_content','utm_term'].forEach(function(k){var v=src.get(k);if(v)keep.set(k,v.slice(0,120));});
        var qs=keep.toString();if(qs)loc=loc+'?'+qs;
      }catch(_){}
      var cfg={allow_google_signals:false,allow_ad_personalization_signals:false,cookie_domain:'auto',cookie_expires:15552000,cookie_update:false,page_location:loc,page_referrer:ref};
      if(debugMode)cfg.debug_mode=true;
      raw('config',GA,cfg);
    }
  }
  window.ACPrivacy={
    analyticsAllowed:function(){return production;},
    cookielessAllowed:function(){return production;},
    choose:function(){},
    openSettings:function(){},
    markAnalyticsLoaded:function(){},
    grantGoogleConsent:function(){if(production)raw('consent','update',granted);}
  };
  function footerLinks(){
    var target=document.querySelector('footer')||document.body;
    if(target.querySelector('a[href$="/terms.html"]'))return;
    var css=document.createElement('link');css.rel='stylesheet';css.href='/assets/css/privacy-consent.eda1c6d92c93.css';document.head.appendChild(css);
    var footer=document.createElement('div');footer.className='ac-policy-access';
    [['privacy',en?'Privacy policy':'Quyền riêng tư'],['terms',en?'Terms':'Điều khoản'],['shipping',en?'Shipping':'Giao hàng'],['returns',en?'Returns & refunds':'Đổi trả & hoàn tiền']].forEach(function(pair){
      var a=document.createElement('a');a.textContent=pair[1];a.href=(en?'/en/':'/')+pair[0]+'.html';footer.append(a);
    });
    target.appendChild(footer);
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',footerLinks,{once:true});else footerLinks();
}());
