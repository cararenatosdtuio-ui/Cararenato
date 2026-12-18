package studio.cararenato.online;

import android.app.*;
import android.content.*;
import android.net.Uri;
import android.os.Bundle;
import android.view.*;
import android.webkit.*;
import android.widget.*;
import android.content.pm.ShortcutInfo;
import android.content.pm.ShortcutManager;
import java.util.ArrayList;

public final class Online extends Activity {
    static final String HOST="cararenato-worlds.bracedpenny128.chatgpt.site";
    static final String HOME="https://"+HOST+"/?app=android";
    static final String[] ROUTES={"friends","messages","moments","avatar"};
    static final String[] LABELS={"친구","메시지","모먼트","아바타"};
    WebView web;
    ProgressBar progress;
    LinearLayout recovery;
    ValueCallback<Uri[]> pending;
    boolean allowed(Uri u) {
        return u!=null&&"https".equals(u.getScheme())&&HOST.equals(u.getHost())
            &&(u.getPort()==-1||u.getPort()==443)&&u.getUserInfo()==null;
    }
    void offline(){startActivity(new Intent(this,studio.cararenato.player.Main.class));}
    void launch(){
        web.setVisibility(View.VISIBLE);
        recovery.setVisibility(View.GONE);
        String route=getIntent().getStringExtra("route");
        for(String item:ROUTES)if(item.equals(route)){web.loadUrl(HOME+"#"+item);return;}
        web.loadUrl(HOME);
    }
    void failed(){
        progress.setVisibility(View.GONE);
        web.setVisibility(View.GONE);
        recovery.setVisibility(View.VISIBLE);
    }
    void shortcuts(){
        ShortcutManager manager=getSystemService(ShortcutManager.class);
        if(manager==null||manager.isRateLimitingActive())return;
        ArrayList<ShortcutInfo> items=new ArrayList<>();
        for(int i=0;i<Math.min(manager.getMaxShortcutCountPerActivity(),ROUTES.length);i++){
            Intent intent=new Intent(this,Online.class).setAction(Intent.ACTION_VIEW).putExtra("route",ROUTES[i]);
            items.add(new ShortcutInfo.Builder(this,ROUTES[i]).setShortLabel(LABELS[i]).setIntent(intent).build());
        }
        try{manager.setDynamicShortcuts(items);}catch(RuntimeException ignored){}
    }
    @Override public void onCreate(Bundle state){
        super.onCreate(state);
        FrameLayout root=new FrameLayout(this);
        root.setBackgroundColor(0xff101115);
        root.setOnApplyWindowInsetsListener((v,insets)->{
            v.setPadding(insets.getSystemWindowInsetLeft(),insets.getSystemWindowInsetTop(),
                insets.getSystemWindowInsetRight(),insets.getSystemWindowInsetBottom());
            return insets.consumeSystemWindowInsets();
        });
        web=new WebView(this);
        web.setBackgroundColor(0xff101115);
        root.addView(web);
        progress=new ProgressBar(this,null,android.R.attr.progressBarStyleHorizontal);
        root.addView(progress,new FrameLayout.LayoutParams(-1,12,Gravity.TOP));
        recovery=new LinearLayout(this);
        recovery.setOrientation(LinearLayout.VERTICAL);recovery.setGravity(Gravity.CENTER);
        TextView title=new TextView(this);title.setText("Cararenato");title.setTextSize(27);
        title.setTextColor(0xffffffff);recovery.addView(title);
        TextView info=new TextView(this);info.setText("서버와 연결되지 않았습니다.");info.setPadding(0,24,0,24);
        recovery.addView(info);
        Button retry=new Button(this);retry.setText("다시 연결");retry.setOnClickListener(v->launch());recovery.addView(retry);
        Button game=new Button(this);game.setText("오프라인 게임 6개");game.setOnClickListener(v->offline());recovery.addView(game);
        root.addView(recovery);setContentView(root);
        WebSettings settings=web.getSettings();
        settings.setJavaScriptEnabled(true);settings.setDomStorageEnabled(true);
        settings.setMediaPlaybackRequiresUserGesture(false);
        settings.setAllowFileAccess(false);settings.setAllowContentAccess(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        settings.setUserAgentString(settings.getUserAgentString()+" CararenatoAndroid/0.3");
        CookieManager.getInstance().setAcceptThirdPartyCookies(web,false);
        web.setWebViewClient(new WebViewClient(){
            @Override public boolean shouldOverrideUrlLoading(WebView w,WebResourceRequest req){
                Uri u=req.getUrl();
                if(req.isForMainFrame()&&"cararenato-offline".equals(u.getScheme())&&req.hasGesture()){
                    offline();return true;
                }
                return !allowed(u);
            }
            @Override public void onReceivedError(WebView w,WebResourceRequest r,WebResourceError e){
                if(r.isForMainFrame())failed();
            }
            @Override public void onReceivedHttpError(WebView w,WebResourceRequest r,WebResourceResponse e){
                if(r.isForMainFrame()&&e.getStatusCode()>=500)failed();
            }
        });
        web.setWebChromeClient(new WebChromeClient(){
            @Override public void onProgressChanged(WebView w,int p){
                progress.setProgress(p);progress.setVisibility(p==100?View.GONE:View.VISIBLE);
            }
            @Override public boolean onShowFileChooser(WebView w,ValueCallback<Uri[]> cb,FileChooserParams params){
                if(w.getUrl()==null||!allowed(Uri.parse(w.getUrl())))return false;
                if(pending!=null)pending.onReceiveValue(null);
                pending=cb;
                Intent picker=new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*");
                try{startActivityForResult(picker,7);}catch(ActivityNotFoundException ex){pending=null;cb.onReceiveValue(null);}
                return true;
            }
        });
        web.setDownloadListener((link,agent,desc,type,length)->{
            Uri uri=Uri.parse(link);
            if(allowed(uri)&&uri.getPath()!=null&&uri.getPath().matches("/(Cararenato-[a-zA-Z0-9-]+[.](apk|exe)|SHA256SUMS[.]txt)")){
                try{startActivity(new Intent(Intent.ACTION_VIEW,uri));}catch(ActivityNotFoundException e){
                    Toast.makeText(this,"브라우저에서 다운로드해 주세요.",Toast.LENGTH_LONG).show();
                }
            }
        });
        launch();shortcuts();
    }
    @Override protected void onActivityResult(int code,int result,Intent intent){
        super.onActivityResult(code,result,intent);
        if(code==7&&pending!=null){
            Uri u=result==RESULT_OK&&intent!=null?intent.getData():null;
            pending.onReceiveValue(u!=null&&"content".equals(u.getScheme())?new Uri[]{u}:null);
            pending=null;
        }
    }
    @Override public void onBackPressed(){
        if(web.getVisibility()!=View.VISIBLE){finish();return;}
        web.evaluateJavascript("typeof window.caraBack==='function' && window.caraBack()",v->{
            if(!"true".equals(v))moveTaskToBack(true);
        });
    }
    @Override public void onPause(){CookieManager.getInstance().flush();web.onPause();super.onPause();}
    @Override public void onResume(){super.onResume();web.onResume();}
    @Override public void onDestroy(){
        if(pending!=null)pending.onReceiveValue(null);
        web.destroy();super.onDestroy();
    }
}
