package com.kite.game.basant.wali.game.festival;

import android.os.Bundle;
import android.util.DisplayMetrics;
import android.view.Gravity;
import android.view.ViewGroup;
import android.webkit.JavascriptInterface;
import android.widget.FrameLayout;

import com.getcapacitor.BridgeActivity;
import com.tradplus.ads.base.bean.TPAdError;
import com.tradplus.ads.base.bean.TPAdInfo;
import com.tradplus.ads.open.TradPlusSdk;
import com.tradplus.ads.open.banner.BannerAdListener;
import com.tradplus.ads.open.banner.TPBanner;
import com.tradplus.ads.open.interstitial.InterstitialAdListener;
import com.tradplus.ads.open.interstitial.TPInterstitial;
import com.tradplus.ads.open.reward.RewardAdListener;
import com.tradplus.ads.open.reward.TPReward;
import com.tradplus.ads.open.splash.SplashAdListener;
import com.tradplus.ads.open.splash.TPSplash;

public class MainActivity extends BridgeActivity {
    private TPBanner bannerLeft;
    private TPBanner bannerRight;
    private TPInterstitial tpInterstitial;
    private TPReward tpReward;
    private TPSplash tpSplash;
    private FrameLayout splashContainer;
    private boolean appOpenShownOnce = false;
    private boolean sdkInitialized = false;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        if (getBridge() != null && getBridge().getWebView() != null) {
            getBridge().getWebView().addJavascriptInterface(new TradPlusBridge(), "TradPlusBridge");
        }
    }

    private int dpToPx(int dp) {
        DisplayMetrics dm = getResources().getDisplayMetrics();
        return Math.round(dp * dm.density);
    }

    public class TradPlusBridge {
        @JavascriptInterface
        public void init(final String appId, final String bannerId, final String interId, final String appOpenId, final String rewardedId) {
            runOnUiThread(() -> {
                if (sdkInitialized) return;
                sdkInitialized = true;

                TradPlusSdk.setTradPlusInitListener(() -> runOnUiThread(() -> {
                    setupBanners(bannerId);
                    setupInterstitial(interId);
                    setupRewarded(rewardedId);
                    if (!appOpenShownOnce) {
                        appOpenShownOnce = true;
                        showAppOpenOnce(appOpenId);
                    }
                }));
                TradPlusSdk.initSdk(MainActivity.this, appId);
            });
        }

        @JavascriptInterface
        public void showInterstitial() {
            runOnUiThread(() -> {
                if (tpInterstitial != null && tpInterstitial.isReady()) {
                    tpInterstitial.showAd(MainActivity.this, "");
                } else if (tpInterstitial != null) {
                    tpInterstitial.loadAd();
                }
            });
        }

        @JavascriptInterface
        public void showRewarded() {
            runOnUiThread(() -> {
                if (tpReward != null && tpReward.isReady()) {
                    tpReward.showAd(MainActivity.this, "");
                } else if (tpReward != null) {
                    tpReward.loadAd();
                }
            });
        }
    }

    private void setupBanners(String bannerId) {
        FrameLayout root = findViewById(android.R.id.content);
        int w = dpToPx(320);
        int h = dpToPx(50);
        int margin = dpToPx(4);

        bannerLeft = new TPBanner(this);
        bannerLeft.setAdListener(new BannerAdListener() {});
        FrameLayout.LayoutParams lpLeft = new FrameLayout.LayoutParams(w, h);
        lpLeft.gravity = Gravity.TOP | Gravity.START;
        lpLeft.setMargins(margin, margin, 0, 0);
        root.addView(bannerLeft, lpLeft);
        bannerLeft.loadAd(bannerId);

        bannerRight = new TPBanner(this);
        bannerRight.setAdListener(new BannerAdListener() {});
        FrameLayout.LayoutParams lpRight = new FrameLayout.LayoutParams(w, h);
        lpRight.gravity = Gravity.TOP | Gravity.END;
        lpRight.setMargins(0, margin, margin, 0);
        root.addView(bannerRight, lpRight);
        bannerRight.loadAd(bannerId);
    }

    private void setupInterstitial(String interId) {
        tpInterstitial = new TPInterstitial(this, interId);
        tpInterstitial.setAdListener(new InterstitialAdListener() {
            @Override public void onAdLoaded(TPAdInfo info) {}
            @Override public void onAdFailed(TPAdError err) {}
            @Override public void onAdImpression(TPAdInfo info) {}
            @Override public void onAdClicked(TPAdInfo info) {}
            @Override public void onAdClosed(TPAdInfo info) {
                tpInterstitial.loadAd();
            }
            @Override public void onAdVideoError(TPAdInfo info, TPAdError err) {}
            @Override public void onAdVideoStart(TPAdInfo info) {}
            @Override public void onAdVideoEnd(TPAdInfo info) {}
        });
        tpInterstitial.loadAd();
    }

    private void setupRewarded(String rewardedId) {
        tpReward = new TPReward(this, rewardedId);
        tpReward.setAdListener(new RewardAdListener() {
            @Override public void onAdLoaded(TPAdInfo info) {}
            @Override public void onAdClicked(TPAdInfo info) {}
            @Override public void onAdImpression(TPAdInfo info) {}
            @Override public void onAdFailed(TPAdError err) {}
            @Override public void onAdClosed(TPAdInfo info) {
                tpReward.loadAd();
            }
            @Override public void onAdReward(TPAdInfo info) {
                runOnUiThread(() -> {
                    if (getBridge() != null && getBridge().getWebView() != null) {
                        getBridge().getWebView().evaluateJavascript(
                            "window._onTradPlusReward && window._onTradPlusReward();", null
                        );
                    }
                });
            }
            @Override public void onAdVideoStart(TPAdInfo info) {}
            @Override public void onAdVideoEnd(TPAdInfo info) {}
            @Override public void onAdVideoError(TPAdInfo info, TPAdError err) {}
        });
        tpReward.loadAd();
    }

    private void showAppOpenOnce(String appOpenId) {
        FrameLayout root = findViewById(android.R.id.content);
        splashContainer = new FrameLayout(this);
        root.addView(splashContainer, new FrameLayout.LayoutParams(
            ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT
        ));
        tpSplash = new TPSplash(this, appOpenId);
        tpSplash.setAdListener(new SplashAdListener() {
            @Override public void onAdLoadFailed(TPAdError err) {
                removeSplashContainer();
            }
            @Override public void onAdClosed(TPAdInfo info) {
                removeSplashContainer();
            }
        });
        tpSplash.loadAd(splashContainer);
    }

    private void removeSplashContainer() {
        runOnUiThread(() -> {
            if (splashContainer != null && splashContainer.getParent() instanceof ViewGroup) {
                ((ViewGroup) splashContainer.getParent()).removeView(splashContainer);
                splashContainer = null;
            }
        });
    }

    @Override
    public void onDestroy() {
        if (bannerLeft != null) bannerLeft.onDestroy();
        if (bannerRight != null) bannerRight.onDestroy();
        super.onDestroy();
    }
}
