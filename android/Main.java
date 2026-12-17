package studio.cararenato.player;
import android.app.Activity;
import android.os.Bundle;
import android.webkit.*;
import java.io.*;
public class Main extends Activity{
 WebView web;
 public void onCreate(Bundle bundle){
 super.onCreate(bundle);web=new WebView(this);setContentView(web);
 web.getSettings().setJavaScriptEnabled(true);web.getSettings().setDomStorageEnabled(true);web.getSettings().setAllowFileAccess(false);web.getSettings().setAllowContentAccess(false);
 web.setWebViewClient(new WebViewClient(){
 public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request){
 String name=request.getUrl().getLastPathSegment();
 try{if(name!=null&&name.matches("[a-z0-9.]+"))return new WebResourceResponse(name.endsWith(".js")?"application/javascript":"text/html","UTF-8",getAssets().open(name));}catch(IOException e){}
 return new WebResourceResponse("text/plain","UTF-8",null);}
 });
 web.loadUrl("https://appassets.androidplatform.net/index.html");
 }
 public void onPause(){web.onPause();super.onPause();}
 public void onResume(){super.onResume();web.onResume();}
}
