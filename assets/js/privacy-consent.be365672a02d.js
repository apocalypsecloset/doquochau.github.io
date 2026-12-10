(function () {
  'use strict';
  if (window.ACPrivacy) return;
  var GA='G-452MPHT894';
  var production=/^(www\.)?apocalypsecloset\.com$/.test(location.hostname);
  var en=document.documentElement.lang.indexOf('en')===0;
  var granted={analytics_storage:'granted',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'};
  window.dataLayer=window.dataLayer||[];
  function raw(){window.dataLayer.push(arguments);}
  window['ga-disable-'+GA]=!production;
  window.gtag=function(){if(arguments[0]==='consent'||production)raw.apply(null,arguments);};
  if(production){
    raw('consent','update',granted);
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
