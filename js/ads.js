// Unified Production Ad Monetization Manager for Toast Drop
// Supports:
//  1. Google AdSense H5 Games Ads (adBreak / adConfig) -> Web (set AD_CONFIG.adsenseClient)
//  2. CrazyGames SDK v3 -> CrazyGames portal (auto-detected)
//  3. GameDistribution SDK -> GD portal (auto-detected)
//  4. Capacitor AdMob Plugin -> Android / iOS App (auto-detected)
//  5. Safe Simulation Fallback -> Local testing before Publisher ID is entered

export const AD_CONFIG = {
  // TODO: 구글 애드센스 발급 후 아래 ID를 본인 ID로 교체하세요 (예: 'ca-pub-1234567890123456')
  adsenseClient: '',
  // 실제 배포 전 테스트 광고 확인 시 true, 실수익 전환 시 false
  adsenseTestMode: true,
  // 전면 광고(Interstitial) 최소 쿨타임 (초) - 유저 이탈 방지용 업계 표준 90초
  interstitialCooldownSec: 90,
  // 전면 광고 노출 주기 (예: 2판/2스테이지마다 1회)
  interstitialEveryN: 2,
};

let lastInterstitialTs = 0;
let roundsSinceInterstitial = 0;

// Initialize Google AdSense H5 Games Ads if Publisher ID is configured
export function initAds() {
  if (AD_CONFIG.adsenseClient && !document.getElementById('adsense-h5-script')) {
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
    window.adConfig({
      preloadAdBreaks: 'on',
      sound: 'on',
    });

    // Activate bottom banner slot if AdSense is live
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

export function getActiveAdProvider() {
  if (window.Capacitor?.Plugins?.AdMob) return 'admob';
  if (window.CrazyGames?.SDK?.ad) return 'crazygames';
  if (window.gdsdk?.showAd) return 'gamedistribution';
  if (AD_CONFIG.adsenseClient && typeof window.adBreak === 'function') return 'adsense_h5';
  return 'simulation';
}

// ==================== REWARDED AD (보상형 광고 - 최고 수익) ====================
export function requestRewardedAd({ name = 'reward', title = '보상을 준비하고 있어요...', onBeforeAd, onAfterAd, onReward, onSimFallback }) {
  const provider = getActiveAdProvider();

  if (provider === 'adsense_h5') {
    window.adBreak({
      type: 'reward',
      name,
      beforeAd: () => onBeforeAd?.(),
      afterAd: () => onAfterAd?.(),
      beforeReward: (showAdFn) => showAdFn(),
      adDismissed: () => onAfterAd?.(),
      adViewed: () => {
        onReward?.();
      },
      adBreakDone: (info) => {
        if (info.breakStatus !== 'viewed' && info.breakStatus !== 'dismissed') {
          onAfterAd?.();
        }
      },
    });
    return;
  }

  if (provider === 'crazygames') {
    onBeforeAd?.();
    window.CrazyGames.SDK.ad.requestAd('rewarded', {
      adFinished: () => {
        onAfterAd?.();
        onReward?.();
      },
      adError: () => onAfterAd?.(),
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

  // Fallback simulation modal when Publisher ID is not yet inserted
  if (onSimFallback) {
    onSimFallback(title, onReward);
  } else {
    onReward?.();
  }
}

// ==================== INTERSTITIAL AD (전면 광고 - 90초 쿨타임) ====================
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
    // Don't annoy during local dev preview before a real SDK is connected
    onAfterAd?.();
    return false;
  }

  lastInterstitialTs = nowSec;
  roundsSinceInterstitial = 0;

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

  if (provider === 'crazygames') {
    onBeforeAd?.();
    window.CrazyGames.SDK.ad.requestAd('midgame', {
      adFinished: () => onAfterAd?.(),
      adError: () => onAfterAd?.(),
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
