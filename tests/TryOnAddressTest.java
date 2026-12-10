package com.aiwardrobe.app;

import java.io.IOException;
import java.net.URI;

/** Exercise the real Java address guard using synthetic inputs and no network calls. */
public final class TryOnAddressTest {
    public static void main(String[] args) throws IOException {
        String path = "/tmp/gradio/abcdefghijklmnop/image.webp";
        String host = "fashn-ai-fashn-vton-1-5.hf.space";
        String route = "/gradio_api/file=" + path;
        String valid = "https://" + host + route;
        if (!TryOn.checkedResultUrl(path, valid).equals(URI.create(valid))) {
            throw new AssertionError("Expected the matching provider image address");
        }
        for (String address : new String[] {
                "https://example.invalid" + route,
                "http://" + host + route,
                "https://" + host + ":444" + route,
                "https://user@" + host + route,
                "https://" + host + ".example.invalid" + route,
                "https://" + host + "/config",
                "https://" + host + route.replace("image.webp", "another.webp"),
                "https://" + host + route.replace("image.webp", "%69mage.webp"),
                valid + "?download=1",
                valid + "#file"
        }) {
            expectRejected(path, address);
        }
        expectRejected("/tmp/gradio/abcdefghijklmnop/..", "https://" + host + "/gradio_api/file=/tmp/gradio/abcdefghijklmnop/..");
        System.out.println("PASS: native try-on requires an exact HTTPS provider cache image address");
    }

    private static void expectRejected(String path, String address) {
        try {
            TryOn.checkedResultUrl(path, address);
            throw new AssertionError("Accepted an unexpected image address");
        } catch (IOException expected) {
            // Rejected before performing a download.
        }
    }
}
