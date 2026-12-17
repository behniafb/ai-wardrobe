package com.aiwardrobe.app;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyProperties;
import android.util.Base64;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import org.json.JSONObject;
import java.io.*;
import java.net.HttpURLConnection;
import java.net.URL;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.security.KeyStore;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import javax.crypto.Cipher;
import javax.crypto.KeyGenerator;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;

/** Android host for the offline UI. Only bundled, trusted HTML can access the bridge. */
public class MainActivity extends Activity {
    private static final String APP_URL = "https://appassets.androidplatform.net/assets/index.html";
    private static final String KEY_ALIAS = "ai_wardrobe_v1_api_keys";
    private static final int PICK_FILE=100, EXPORT_FILE=101;
    private WebView web;
    private ValueCallback<Uri[]> chooser;
    private String exportRequest, exportContent;
    private boolean exportImage;
    private final Object backupLock = new Object();
    private BackupTransfer backupTransfer;
    private String backupJob;
    private String backupFilename, backupMime;
    private BackupTransfer selectedBackup;
    private final ExecutorService io = Executors.newSingleThreadExecutor();
    private final ExecutorService weatherIo = Executors.newSingleThreadExecutor();
    private final TryOn tryOn = new TryOn();

    @Override public void onCreate(Bundle saved) {
        super.onCreate(saved);
        web = new WebView(this);
        web.setBackgroundColor(0xfff6f2ec);
        WebSettings w=web.getSettings();
        w.setJavaScriptEnabled(true); w.setDomStorageEnabled(true); w.setDatabaseEnabled(true);
        w.setAllowFileAccess(false); w.setAllowContentAccess(true);
        w.setAllowFileAccessFromFileURLs(false); w.setAllowUniversalAccessFromFileURLs(false);
        w.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        w.setJavaScriptCanOpenWindowsAutomatically(false); w.setSupportMultipleWindows(false);
        web.addJavascriptInterface(new Bridge(),"WardrobeNative");
        web.setWebViewClient(new WebViewClient(){
            // Stable, isolated HTTPS origin for IndexedDB; bundled app only, no remote page loads.
            @Override public WebResourceResponse shouldInterceptRequest(WebView v,WebResourceRequest r){
                String url=r.getUrl().toString();
                if(APP_URL.equals(url))try{return new WebResourceResponse("text/html","UTF-8",getAssets().open("index.html"));}catch(IOException ignored){}
                String prefix="https://appassets.androidplatform.net/assets/";
                String[] localAssets={"vendor/ort.min.js","vendor/ort-wasm-simd-threaded.mjs","vendor/ort-wasm-simd-threaded.wasm","vendor/u2netp.onnx"};
                for(String asset:localAssets)if((prefix+asset).equals(url))try{
                    String mime=asset.endsWith(".wasm")?"application/wasm":asset.endsWith(".onnx")?"application/octet-stream":"text/javascript";
                    return new WebResourceResponse(mime,null,getAssets().open(asset));
                }catch(IOException e){return new WebResourceResponse("text/plain","UTF-8",404,"Missing asset",java.util.Collections.emptyMap(),new ByteArrayInputStream(new byte[0]));}
                String scheme=r.getUrl().getScheme();
                if("http".equalsIgnoreCase(scheme)||"https".equalsIgnoreCase(scheme))return new WebResourceResponse("text/plain","UTF-8",403,"Blocked",java.util.Collections.emptyMap(),new ByteArrayInputStream(new byte[0]));
                return null;
            }
            @Override public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest r){return !APP_URL.equals(r.getUrl().toString());}
            @Override public boolean shouldOverrideUrlLoading(WebView v,String url){return !APP_URL.equals(url);}
        });
        web.setWebChromeClient(new WebChromeClient(){
            @Override public boolean onShowFileChooser(WebView view,ValueCallback<Uri[]> callback,FileChooserParams params){
                if(chooser!=null)chooser.onReceiveValue(null);chooser=callback;
                try{
                    Intent picker = new Intent(Intent.ACTION_OPEN_DOCUMENT);
                    picker.addCategory(Intent.CATEGORY_OPENABLE);
                    String[] raw=params.getAcceptTypes();boolean images=false;
                    if(raw!=null)for(String s:raw)if(s!=null&&s.contains("image/"))images=true;
                    picker.setType(images?"image/*":"*/*");
                    picker.putExtra(Intent.EXTRA_ALLOW_MULTIPLE,params.getMode()==FileChooserParams.MODE_OPEN_MULTIPLE);
                    picker.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                    startActivityForResult(picker,PICK_FILE);return true;
                }catch(Exception e){chooser.onReceiveValue(null);chooser=null;return false;}
            }
        });
        setContentView(web);web.loadUrl(APP_URL);
    }
    @Override protected void onActivityResult(int requestCode,int resultCode,Intent data){
        super.onActivityResult(requestCode,resultCode,data);
        if(requestCode==PICK_FILE&&chooser!=null){Uri[] result=null;if(resultCode==RESULT_OK&&data!=null){if(data.getClipData()!=null){int n=data.getClipData().getItemCount();result=new Uri[n];for(int i=0;i<n;i++)result[i]=data.getClipData().getItemAt(i).getUri();}else if(data.getData()!=null)result=new Uri[]{data.getData()};}chooser.onReceiveValue(result);chooser=null;}
        if(requestCode==EXPORT_FILE){
            final String id=exportRequest,content=exportContent;
            final boolean image=exportImage;
            final BackupTransfer staged=selectedBackup;
            exportRequest=null;exportContent=null;exportImage=false;selectedBackup=null;
            if(id==null)return;
            if(resultCode!=RESULT_OK||data==null||data.getData()==null){
                if(staged!=null)staged.close();
                reply(id,false,"Save canceled.");return;
            }
            final Uri uri=data.getData();
            io.execute(()->{
                try(OutputStream out=getContentResolver().openOutputStream(uri,"wt")){
                    if(out==null)throw new IOException();
                    if(staged!=null)staged.copyTo(out);
                    else out.write(image?Base64.decode(content,Base64.NO_WRAP):content.getBytes(StandardCharsets.UTF_8));
                }catch(Exception e){
                    reply(id,false,"Could not write the file. Check free space and remove any incomplete backup.");
                    return;
                }finally{if(staged!=null)staged.close();}
                reply(id,true,"Saved");
            });
        }
    }
    @Override public void onBackPressed(){web.evaluateJavascript("window.wardrobeBack && window.wardrobeBack()",r->{if(!"true".equals(r))super.onBackPressed();});}
    private void reply(String request,boolean ok,String result){runOnUiThread(()->{if(web!=null)web.evaluateJavascript("window.__wardrobeNativeResult("+JSONObject.quote(request)+","+ok+","+JSONObject.quote(result)+")",null);});}
    private static boolean providerAllowed(String provider){return "groq".equals(provider)||"openrouter".equals(provider);}
    private SecretKey key() throws Exception{KeyStore ks=KeyStore.getInstance("AndroidKeyStore");ks.load(null);if(!ks.containsAlias(KEY_ALIAS)){KeyGenerator kg=KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES,"AndroidKeyStore");kg.init(new KeyGenParameterSpec.Builder(KEY_ALIAS,KeyProperties.PURPOSE_ENCRYPT|KeyProperties.PURPOSE_DECRYPT).setBlockModes(KeyProperties.BLOCK_MODE_GCM).setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE).setKeySize(256).build());kg.generateKey();}return (SecretKey)ks.getKey(KEY_ALIAS,null);}
    private void putKey(String provider,String value)throws Exception{Cipher c=Cipher.getInstance("AES/GCM/NoPadding");c.init(Cipher.ENCRYPT_MODE,key());String iv=Base64.encodeToString(c.getIV(),Base64.NO_WRAP),enc=Base64.encodeToString(c.doFinal(value.getBytes(StandardCharsets.UTF_8)),Base64.NO_WRAP);if(!getSharedPreferences("secure_keys",MODE_PRIVATE).edit().putString(provider,iv+":"+enc).commit())throw new IOException("Credential storage failed.");}
    private String readKey(String provider)throws Exception{String raw=getSharedPreferences("secure_keys",MODE_PRIVATE).getString(provider,"");if(raw.isEmpty())return "";String[] parts=raw.split(":",2);Cipher c=Cipher.getInstance("AES/GCM/NoPadding");c.init(Cipher.DECRYPT_MODE,key(),new GCMParameterSpec(128,Base64.decode(parts[0],Base64.NO_WRAP)));return new String(c.doFinal(Base64.decode(parts[1],Base64.NO_WRAP)),StandardCharsets.UTF_8);}
    private class Bridge {
        @JavascriptInterface public void weatherSearch(String request,String query){
            if(query==null||query.trim().length()<2||query.length()>100){reply(request,false,"Enter a city name between 2 and 100 characters.");return;}
            try{weatherRequest(request,"https://geocoding-api.open-meteo.com/v1/search?name="+URLEncoder.encode(query.trim(),"UTF-8")+"&count=8&language=en&format=json");}
            catch(Exception e){reply(request,false,"City search unavailable.");}
        }
        @JavascriptInterface public void weatherForecast(String request,double latitude,double longitude){
            if(!Double.isFinite(latitude)||!Double.isFinite(longitude)||latitude < -90||latitude > 90||longitude < -180||longitude > 180){reply(request,false,"Invalid weather location.");return;}
            weatherRequest(request,"https://api.open-meteo.com/v1/forecast?latitude="+Double.toString(latitude)+"&longitude="+Double.toString(longitude)+"&current=temperature_2m,apparent_temperature,weather_code,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min,apparent_temperature_max,apparent_temperature_min,precipitation_probability_max,wind_speed_10m_max&temperature_unit=celsius&wind_speed_unit=kmh&timezone=auto&forecast_days=14");
        }
        @JavascriptInterface public void saveKey(String request,String provider,String value){io.execute(()->{try{if(!providerAllowed(provider)||value.length()>512)throw new IllegalArgumentException();putKey(provider,value);reply(request,true,"Saved");}catch(Exception e){reply(request,false,"Could not securely save the API key.");}});}
        @JavascriptInterface public void clearKeys(String request){io.execute(()->{try{if(!getSharedPreferences("secure_keys",MODE_PRIVATE).edit().clear().commit())throw new IOException("Credential removal failed.");KeyStore ks=KeyStore.getInstance("AndroidKeyStore");ks.load(null);if(ks.containsAlias(KEY_ALIAS))ks.deleteEntry(KEY_ALIAS);reply(request,true,"Cleared");}catch(Exception e){reply(request,false,"Could not clear keys.");}});}
        @JavascriptInterface public void requestAI(String request,String provider,String payload){io.execute(()->{HttpURLConnection conn=null;try{
            if(!providerAllowed(provider)||payload.length()>8_000_000)throw new IOException("Invalid request.");
            JSONObject json=new JSONObject(payload);String model=json.optString("model");if("openrouter".equals(provider)&&!"openrouter/free".equals(model))throw new IOException("Only free OpenRouter routing is allowed.");if("groq".equals(provider)&&!"openai/gpt-oss-20b".equals(model)&&!"qwen/qwen3.8-27b".equals(model))throw new IOException("Unsupported model.");
            String apiKey=readKey(provider);if(apiKey.isEmpty()){reply(request,false,"Enter an API key in Profile → AI settings.");return;}
            URL url=new URL("groq".equals(provider)?"https://api.groq.com/openai/v1/chat/completions":"https://openrouter.ai/api/v1/chat/completions");conn=(HttpURLConnection)url.openConnection();conn.setConnectTimeout(12000);conn.setReadTimeout(45000);conn.setInstanceFollowRedirects(false);conn.setRequestMethod("POST");conn.setRequestProperty("Authorization","Bearer "+apiKey);conn.setRequestProperty("Content-Type","application/json");conn.setDoOutput(true);try(OutputStream out=conn.getOutputStream()){out.write(payload.getBytes(StandardCharsets.UTF_8));}int code=conn.getResponseCode();if(code!=200){JSONObject failure=new JSONObject();failure.put("status",code);failure.put("retryAfter",conn.getHeaderField("Retry-After"));failure.put("message",code==429?"Free quota reached. Waiting before retry.":"Provider returned HTTP "+code+". Check key, model availability and quota.");reply(request,false,"AI_HTTP:"+failure.toString());return;}try(InputStream in=conn.getInputStream();ByteArrayOutputStream out=new ByteArrayOutputStream()){byte[] buffer=new byte[8192];int n;while((n=in.read(buffer))!=-1){if(out.size()+n>2_000_000)throw new IOException("Response too large");out.write(buffer,0,n);}reply(request,true,out.toString("UTF-8"));}
        }catch(Exception e){reply(request,false,"AI unavailable. Check connection, API key and free quota.");}finally{if(conn!=null)conn.disconnect();}});}
        @JavascriptInterface public void startTryOn(String request,String job,String person,String garment,String category,String photoType){
            try{tryOn.start(job,person,garment,category,photoType);reply(request,true,"Started");}
            catch(IOException e){reply(request,false,e.getMessage());}
        }
        @JavascriptInterface public void pollTryOn(String request,String job){
            try{reply(request,true,tryOn.poll(job));}catch(Exception e){reply(request,false,"Try-on was interrupted. Start again when ready.");}
        }
        @JavascriptInterface public void cancelTryOn(String request,String job){tryOn.cancel(job);reply(request,true,"Canceled");}
        @JavascriptInterface public void takeTryOnResult(String request,String job){
            try{reply(request,true,tryOn.take(job));}catch(IOException e){reply(request,false,e.getMessage());}
        }
        @JavascriptInterface public void saveTryOnImage(String request,String base64){
            if(base64==null||base64.length()>2_800_000||!base64.matches("[A-Za-z0-9+/]+={0,2}")){
                reply(request,false,"The preview image is invalid.");return;
            }
            chooseExport(request,"AI-Wardrobe-generated-preview.jpg","image/jpeg",base64,true);
        }
        @JavascriptInterface public void exportFile(String request,String filename,String content){
            if(content==null||content.length()>100_000_000){reply(request,false,"Export exceeds size limit.");return;}
            chooseExport(request,filename,filename.endsWith(".json")?"application/json":"application/x-yaml",content,false);
        }
        @JavascriptInterface public void beginBackup(String request,String job,String filename,String mime){
            if(job==null||!job.matches("[A-Za-z0-9_-]{1,80}")||filename==null||!filename.matches("wardrobe-[A-Za-z0-9-]+\\.(json|yaml)")
                    ||!("application/json".equals(mime)||"application/x-yaml".equals(mime))){
                reply(request,false,"Invalid backup request.");return;
            }
            synchronized(backupLock){
                if(backupTransfer!=null||exportRequest!=null){reply(request,false,"Another save is in progress.");return;}
                try{backupTransfer=new BackupTransfer(getCacheDir());backupJob=job;backupFilename=filename;backupMime=mime;}
                catch(IOException error){reply(request,false,"Could not prepare backup storage.");return;}
            }
            reply(request,true,"Ready");
        }
        @JavascriptInterface public void appendBackup(String request,String job,String chunk){
            synchronized(backupLock){
                if(backupTransfer==null||!backupJob.equals(job)){reply(request,false,"Backup transfer was interrupted.");return;}
                try{backupTransfer.append(chunk);reply(request,true,"Written");}
                catch(IOException error){reply(request,false,error.getMessage());}
            }
        }
        @JavascriptInterface public void abortBackup(String request,String job){
            synchronized(backupLock){
                if(backupTransfer!=null&&backupJob.equals(job)){
                    backupTransfer.close();backupTransfer=null;backupJob=null;backupFilename=null;backupMime=null;
                }
            }
            reply(request,true,"Canceled");
        }
        @JavascriptInterface public void finishBackup(String request,String job){
            final BackupTransfer staged;
            final String filename,mime;
            synchronized(backupLock){
                if(backupTransfer==null||!backupJob.equals(job)){reply(request,false,"Backup transfer was interrupted.");return;}
                try{backupTransfer.finish();}
                catch(IOException error){reply(request,false,error.getMessage());return;}
                staged=backupTransfer;
                filename=backupFilename;mime=backupMime;
                backupTransfer=null;backupJob=null;backupFilename=null;backupMime=null;
            }
            runOnUiThread(()->{
                if(exportRequest!=null){staged.close();reply(request,false,"Another save is in progress.");return;}
                exportRequest=request;selectedBackup=staged;
                try{
                    Intent intent=new Intent(Intent.ACTION_CREATE_DOCUMENT);
                    intent.addCategory(Intent.CATEGORY_OPENABLE);
                    intent.setType(mime);
                    intent.putExtra(Intent.EXTRA_TITLE,filename);
                    startActivityForResult(intent,EXPORT_FILE);
                }catch(Exception error){
                    exportRequest=null;selectedBackup=null;staged.close();
                    reply(request,false,"Could not open the document picker.");
                }
            });
        }
    }
    private void chooseExport(String request,String filename,String mime,String content,boolean image){
        runOnUiThread(()->{
            if(exportRequest!=null){reply(request,false,"Another save is in progress.");return;}
            exportRequest=request;exportContent=content;exportImage=image;
            try{
                Intent intent=new Intent(Intent.ACTION_CREATE_DOCUMENT);
                intent.addCategory(Intent.CATEGORY_OPENABLE);
                intent.setType(mime);
                intent.putExtra(Intent.EXTRA_TITLE,filename);
                startActivityForResult(intent,EXPORT_FILE);
            }catch(Exception e){exportRequest=null;exportContent=null;exportImage=false;reply(request,false,"Could not open the document picker.");}
        });
    }
    private void weatherRequest(String request,String url){weatherIo.execute(()->{HttpURLConnection conn=null;try{
        conn=(HttpURLConnection)new URL(url).openConnection();conn.setConnectTimeout(10000);conn.setReadTimeout(15000);conn.setInstanceFollowRedirects(false);conn.setRequestProperty("Accept","application/json");conn.setRequestProperty("User-Agent","AI-Wardrobe");int code=conn.getResponseCode();if(code!=200){reply(request,false,code==429?"Weather request limit reached. Try again later.":"Weather unavailable. Try again later.");return;}
        try(InputStream in=conn.getInputStream();ByteArrayOutputStream out=new ByteArrayOutputStream()){byte[] buffer=new byte[4096];int n;while((n=in.read(buffer))!=-1){if(out.size()+n>300000)throw new IOException("Weather response too large");out.write(buffer,0,n);}reply(request,true,out.toString("UTF-8"));}
    }catch(Exception e){reply(request,false,"Weather unavailable. Check your connection and try again.");}finally{if(conn!=null)conn.disconnect();}});}
    @Override protected void onDestroy(){tryOn.close();synchronized(backupLock){if(backupTransfer!=null)backupTransfer.close();backupTransfer=null;backupJob=null;backupFilename=null;backupMime=null;}if(selectedBackup!=null)selectedBackup.close();if(web!=null){web.removeJavascriptInterface("WardrobeNative");web.destroy();web=null;}io.shutdownNow();weatherIo.shutdownNow();super.onDestroy();}
}
