// Unified Production Ad & Portal Lifecycle Manager for Toast Drop
// Supports:
//  1. CrazyGames SDK v3 (Primary Web Portal: auto-init, gameplayStart/Stop, happytime, rewarded/midgame ads)
//  2. Google AdSense H5 Games Ads (adBreak / adConfig) -> Custom Domain Web
//  3. GameDistribution SDK -> GD Portal
//  4. Capacitor AdMob Plugin -> Android / iOS App
//  5. Safe Preview Fallback -> Local testing

export const AD_CONFIG = {
  adsenseClient: '',
  adsenseTestMode: true,
  interstitialCooldownSec: 90,
  interstitialEveryN: 2,
};

let lastInterstitialTs = 0;
let roundsSinceInterstitial = 0;
let crazySdkReady = false;
let yandexSdk = null;

export function isYandexGamesEnv() {
  return Boolean(
    yandexSdk ||
    typeof window.YaGames !== 'undefined' ||
    /yandex\./i.test(document.referrer || '') ||
    /playhop\./i.test(document.referrer || '')
  );
}

export function isCrazyGamesEnv() {
  return Boolean(
    /crazygames\./i.test(document.referrer || '') ||
    /crazygames\./i.test(location.hostname || '')
  );
}

export function isPortalEnv() {
  return isCrazyGamesEnv() || isYandexGamesEnv();
}

export async function initAds() {
  // 1. Yandex Games SDK v2 initialization (Playhop / Yandex Games)
  if (typeof window.YaGames !== 'undefined' && typeof window.YaGames.init === 'function') {
    try {
      yandexSdk = await window.YaGames.init();
      yandexSdk.features?.LoadingAPI?.ready();
    } catch {
      yandexSdk = null;
    }
  }

  // 2. CrazyGames SDK v3 initialization (ONLY when hosted/embedded on CrazyGames)
  if (!yandexSdk && isCrazyGamesEnv() && window.CrazyGames?.SDK) {
    try {
      await window.CrazyGames.SDK.init();
      crazySdkReady = true;
    } catch {
      crazySdkReady = false;
    }
  }

  // Hide external links when running inside a game portal (QA policy requirement)
  if (isPortalEnv()) {
    const priv = document.querySelector('.privacy-link');
    if (priv) priv.style.display = 'none';
    document.querySelectorAll('.btn-share').forEach((b) => (b.style.display = 'none'));
  }

  // 3. Google AdSense H5 Games Ads (only on standalone domain when Publisher ID is set)
  if (!isPortalEnv() && AD_CONFIG.adsenseClient && !document.getElementById('adsense-h5-script')) {
    const script = document.createElement('script');
    script.id = 'adsense-h5-script';
    script.async = true;
    script.crossOrigin = 'anonymous';
    script.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${AD_CONFIG.adsenseClient}`;
    if (AD_CONFIG.adsenseTestMode) {
      script.setAttribute('data-adbreak-test', 'on');
    }
    document.head.appendChild(script);

    window.adsbygoogle = window.adsbygoogle || [];
    window.adBreak = window.adConfig = function (o) {
      window.adsbygoogle.push(o);
    };
    window.adConfig({ preloadAdBreaks: 'on', sound: 'on' });

    const banner = document.getElementById('ad-banner-slot');
    if (banner) {
      banner.classList.add('live');
      banner.innerHTML = `<ins class="adsbygoogle" style="display:inline-block;width:320px;height:50px" data-ad-client="${AD_CONFIG.adsenseClient}"></ins>`;
      try {
        window.adsbygoogle.push({});
      } catch {
        // ignore
      }
    }
  }
}

// Portal Gameplay Lifecycle Hooks (CrazyGames + Yandex Games)
export function notifyGameplayStart() {
  if (yandexSdk?.features?.GameplayAPI?.start) {
    try { yandexSdk.features.GameplayAPI.start(); } catch {}
  }
  if (crazySdkReady && window.CrazyGames?.SDK?.game?.gameplayStart) {
    try { window.CrazyGames.SDK.game.gameplayStart(); } catch {}
  }
}

export function notifyGameplayStop() {
  if (yandexSdk?.features?.GameplayAPI?.stop) {
    try { yandexSdk.features.GameplayAPI.stop(); } catch {}
  }
  if (crazySdkReady && window.CrazyGames?.SDK?.game?.gameplayStop) {
    try { window.CrazyGames.SDK.game.gameplayStop(); } catch {}
  }
}

export function notifyHappyTime() {
  if (crazySdkReady && window.CrazyGames?.SDK?.game?.happytime) {
    try { window.CrazyGames.SDK.game.happytime(); } catch {}
  }
}

export function getActiveAdProvider() {
  if (window.Capacitor?.Plugins?.AdMob) return 'admob';
  if (yandexSdk?.adv) return 'yandex';
  if (crazySdkReady && window.CrazyGames?.SDK?.ad) return 'crazygames';
  if (window.gdsdk?.showAd) return 'gamedistribution';
  if (AD_CONFIG.adsenseClient && typeof window.adBreak === 'function') return 'adsense_h5';
  return 'simulation';
}

// ==================== REWARDED AD ====================
export function requestRewardedAd({ name = 'reward', title = 'Loading reward...', onBeforeAd, onAfterAd, onReward, onSimFallback }) {
  const provider = getActiveAdProvider();

  if (provider === 'yandex') {
    let rewarded = false;
    yandexSdk.adv.showRewardedVideo({
      callbacks: {
        onOpen: () => onBeforeAd?.(),
        onRewarded: () => { rewarded = true; },
        onClose: () => {
          onAfterAd?.();
          if (rewarded) onReward?.();
        },
        onError: () => onAfterAd?.(),
      },
    });
    return;
  }

  if (provider === 'crazygames') {
    window.CrazyGames.SDK.ad.requestAd('rewarded', {
      adStarted: () => onBeforeAd?.(),
      adFinished: () => {
        onAfterAd?.();
        onReward?.();
      },
      adError: () => onAfterAd?.(),
    });
    return;
  }

  if (provider === 'adsense_h5') {
    window.adBreak({
      type: 'reward',
      name,
      beforeAd: () => onBeforeAd?.(),
      afterAd: () => onAfterAd?.(),
      beforeReward: (showAdFn) => showAdFn(),
      adDismissed: () => onAfterAd?.(),
      adViewed: () => onReward?.(),
      adBreakDone: (info) => {
        if (info.breakStatus !== 'viewed' && info.breakStatus !== 'dismissed') {
          onAfterAd?.();
        }
      },
    });
    return;
  }

  if (provider === 'gamedistribution') {
    onBeforeAd?.();
    window.gdsdk
      .showAd('rewarded')
      .then(() => {
        onAfterAd?.();
        onReward?.();
      })
      .catch(() => onAfterAd?.());
    return;
  }

  if (provider === 'admob') {
    onBeforeAd?.();
    window.Capacitor.Plugins.AdMob.showRewardVideoAd()
      .then(() => {
        onAfterAd?.();
        onReward?.();
      })
      .catch(() => onAfterAd?.());
    return;
  }

  if (onSimFallback) {
    onSimFallback(title, onReward);
  } else {
    onReward?.();
  }
}

// ==================== INTERSTITIAL / MIDGAME AD ====================
export function maybeShowInterstitial({ reason = 'next', onBeforeAd, onAfterAd } = {}) {
  roundsSinceInterstitial++;
  const nowSec = performance.now() / 1000;
  const cooldownReady = nowSec - lastInterstitialTs >= AD_CONFIG.interstitialCooldownSec;

  if (roundsSinceInterstitial < AD_CONFIG.interstitialEveryN || !cooldownReady) {
    onAfterAd?.();
    return false;
  }

  const provider = getActiveAdProvider();
  if (provider === 'simulation') {
    onAfterAd?.();
    return false;
  }

  lastInterstitialTs = nowSec;
  roundsSinceInterstitial = 0;

  if (provider === 'yandex') {
    yandexSdk.adv.showFullscreenAdv({
      callbacks: {
        onOpen: () => onBeforeAd?.(),
        onClose: () => onAfterAd?.(),
        onError: () => onAfterAd?.(),
      },
    });
    return true;
  }

  if (provider === 'crazygames') {
    window.CrazyGames.SDK.ad.requestAd('midgame', {
      adStarted: () => onBeforeAd?.(),
      adFinished: () => onAfterAd?.(),
      adError: () => onAfterAd?.(),
    });
    return true;
  }

  if (provider === 'adsense_h5') {
    window.adBreak({
      type: reason === 'retry' ? 'browse' : 'next',
      name: `interstitial_${reason}`,
      beforeAd: () => onBeforeAd?.(),
      afterAd: () => onAfterAd?.(),
      adBreakDone: () => onAfterAd?.(),
    });
    return true;
  }

  if (provider === 'gamedistribution') {
    onBeforeAd?.();
    window.gdsdk.showAd('interstitial').finally(() => onAfterAd?.());
    return true;
  }

  if (provider === 'admob') {
    onBeforeAd?.();
    window.Capacitor.Plugins.AdMob.showInterstitial().finally(() => onAfterAd?.());
    return true;
  }

  onAfterAd?.();
  return false;
}
