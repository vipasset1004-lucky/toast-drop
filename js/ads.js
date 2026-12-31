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

export function isCrazyGamesEnv() {
  return Boolean(
    crazySdkReady ||
    window.CrazyGames?.SDK ||
    /crazygames\.com/i.test(document.referrer || '') ||
    /crazygames\.com/i.test(location.hostname || '')
  );
}

export async function initAds() {
  // 1. CrazyGames SDK v3 initialization
  if (window.CrazyGames?.SDK) {
    try {
      await window.CrazyGames.SDK.init();
      crazySdkReady = true;
    } catch {
      // Running outside CrazyGames portal (e.g., localhost / GitHub Pages)
      crazySdkReady = false;
    }
  }

  // Hide external links when running inside CrazyGames portal (QA policy requirement)
  if (isCrazyGamesEnv()) {
    const priv = document.querySelector('.privacy-link');
    if (priv) priv.style.display = 'none';
    document.querySelectorAll('.btn-share').forEach((b) => (b.style.display = 'none'));
  }

  // 2. Google AdSense H5 Games Ads (only if not on CrazyGames and Publisher ID is set)
  if (!isCrazyGamesEnv() && AD_CONFIG.adsenseClient && !document.getElementById('adsense-h5-script')) {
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

// CrazyGames SDK v3 Gameplay Lifecycle Hooks (required for Full Launch QA!)
export function notifyGameplayStart() {
  if (crazySdkReady && window.CrazyGames?.SDK?.game?.gameplayStart) {
    try {
      window.CrazyGames.SDK.game.gameplayStart();
    } catch {
      // ignore
    }
  }
}

export function notifyGameplayStop() {
  if (crazySdkReady && window.CrazyGames?.SDK?.game?.gameplayStop) {
    try {
      window.CrazyGames.SDK.game.gameplayStop();
    } catch {
      // ignore
    }
  }
}

export function notifyHappyTime() {
  if (crazySdkReady && window.CrazyGames?.SDK?.game?.happytime) {
    try {
      window.CrazyGames.SDK.game.happytime();
    } catch {
      // ignore
    }
  }
}

export function getActiveAdProvider() {
  if (window.Capacitor?.Plugins?.AdMob) return 'admob';
  if (crazySdkReady && window.CrazyGames?.SDK?.ad) return 'crazygames';
  if (window.gdsdk?.showAd) return 'gamedistribution';
  if (AD_CONFIG.adsenseClient && typeof window.adBreak === 'function') return 'adsense_h5';
  return 'simulation';
}

// ==================== REWARDED AD ====================
export function requestRewardedAd({ name = 'reward', title = 'Loading reward...', onBeforeAd, onAfterAd, onReward, onSimFallback }) {
  const provider = getActiveAdProvider();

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
