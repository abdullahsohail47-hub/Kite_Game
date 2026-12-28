/**
 * ads.js
 * TradPlus Ads integration manager with configured App ID & Ad Unit IDs.
 */

export const TRADPLUS_CONFIG = {
    APP_ID: 'FC309FA24DAD58817BA016FD0EB46C11',
    BANNER_ID: '992C2250946453F08C8E7C149F60B812',
    INTERSTITIAL_ID: 'C326195A06120F7A0F16E98DA915A012',
    APP_OPEN_ID: '6324626E970E29DC6A0C222BEECD9212',
    REWARDED_ID: '8BF4F37350EA9DAC846844874618D012'
};

class TradPlusAds {
    constructor() {
        this.initialized = false;
    }

    init() {
        if (this.initialized) return;
        this.initialized = true;
        if (window.TradPlusBridge) {
            window.TradPlusBridge.init(
                TRADPLUS_CONFIG.APP_ID,
                TRADPLUS_CONFIG.BANNER_ID,
                TRADPLUS_CONFIG.INTERSTITIAL_ID,
                TRADPLUS_CONFIG.APP_OPEN_ID,
                TRADPLUS_CONFIG.REWARDED_ID
            );
        }
    }

    showInterstitial() {
        if (window.TradPlusBridge) {
            window.TradPlusBridge.showInterstitial();
        }
    }

    showRewarded(onReward) {
        window._onTradPlusReward = () => {
            if (typeof onReward === 'function') onReward();
        };
        if (window.TradPlusBridge) {
            window.TradPlusBridge.showRewarded();
        }
    }
}

export const adsManager = new TradPlusAds();
