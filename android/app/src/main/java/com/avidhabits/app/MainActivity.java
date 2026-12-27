package com.avidhabits.app;

import android.Manifest;
import android.content.pm.ApplicationInfo;
import android.content.pm.PackageManager;
import android.os.Build;
import android.os.Bundle;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.widget.FrameLayout;

import androidx.activity.EdgeToEdge;
import androidx.core.app.ActivityCompat;
import androidx.core.content.ContextCompat;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    private static final int LOCAL_NETWORK_PERMISSION_REQUEST = 1001;

    private View navigationBarScrim;

    @Override
    public void onCreate(Bundle savedInstanceState) {
        requestLocalNetworkPermissionIfNeeded();
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);

        int scrimColor = ContextCompat.getColor(this, R.color.navigationBarScrim);

        // Pre-Android 15: the system draws the navigation bar itself and honours this color.
        // Not set on newer versions: some devices still apply it, which would stack on top of
        // the scrim below and make the bar look opaque.
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.VANILLA_ICE_CREAM) {
            getWindow().setNavigationBarColor(scrimColor);
        }

        // Android 15+ (edge-to-edge is enforced): the web content is drawn behind the navigation
        // bar, so we paint our own scrim behind the buttons.
        navigationBarScrim = new View(this);
        navigationBarScrim.setBackgroundColor(scrimColor);
        ViewGroup content = findViewById(android.R.id.content);
        content.addView(
            navigationBarScrim,
            new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, 0, Gravity.BOTTOM)
        );

        ViewCompat.setOnApplyWindowInsetsListener(getWindow().getDecorView(), (view, insets) -> {
            // The tappable inset is only non-zero with the 3-button navigation. With gesture
            // navigation there are no buttons to protect, so no scrim is drawn.
            Insets tappable = insets.getInsetsIgnoringVisibility(WindowInsetsCompat.Type.tappableElement());
            ViewGroup.LayoutParams params = navigationBarScrim.getLayoutParams();
            if (params.height != tappable.bottom) {
                params.height = tappable.bottom;
                navigationBarScrim.setLayoutParams(params);
            }
            return ViewCompat.onApplyWindowInsets(view, insets);
        });
    }

    /**
     * Android 17 (API 37) blocks WebView traffic to LAN addresses unless the app holds
     * ACCESS_LOCAL_NETWORK (declared in the debug manifest). Only debug builds talk to the local
     * dev backend, so release builds never ask for this "Nearby devices" permission.
     */
    private void requestLocalNetworkPermissionIfNeeded() {
        boolean debuggable = (getApplicationInfo().flags & ApplicationInfo.FLAG_DEBUGGABLE) != 0;
        if (!debuggable || Build.VERSION.SDK_INT < 37) return;
        if (ContextCompat.checkSelfPermission(this, Manifest.permission.ACCESS_LOCAL_NETWORK)
                == PackageManager.PERMISSION_GRANTED) return;
        ActivityCompat.requestPermissions(
            this,
            new String[]{Manifest.permission.ACCESS_LOCAL_NETWORK},
            LOCAL_NETWORK_PERMISSION_REQUEST
        );
    }

    @Override
    public void onRequestPermissionsResult(int requestCode, String[] permissions, int[] grantResults) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults);
        if (requestCode != LOCAL_NETWORK_PERMISSION_REQUEST) return;
        // The first page load failed while the dialog was open: reload once access is granted.
        if (grantResults.length > 0 && grantResults[0] == PackageManager.PERMISSION_GRANTED
                && getBridge() != null) {
            getBridge().getWebView().reload();
        }
    }

    @Override
    public void onResume() {
        super.onResume();
        // Capacitor's SystemBars plugin applies the status bar's icon style to the navigation bar
        // too (dark icons). The scrim is dark, so the navigation buttons must be light.
        WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView())
            .setAppearanceLightNavigationBars(false);
    }
}
