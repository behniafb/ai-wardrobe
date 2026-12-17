package com.aiwardrobe.app;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.security.MessageDigest;

/** Large synthetic export and failure recovery without owner images or Android services. */
public final class BackupTransferTest {
    public static void main(String[] args) throws Exception {
        File directory = Files.createTempDirectory("wardrobe-backup-test-").toFile();
        try {
            byte[] expected = buildExpected();
            byte[] copied;
            try (BackupTransfer transfer = new BackupTransfer(directory)) {
                String json = new String(expected, StandardCharsets.UTF_8);
                for (int at = 0; at < json.length(); at += 16_384) {
                    transfer.append(json.substring(at, Math.min(json.length(), at + 16_384)));
                }
                transfer.finish();
                ByteArrayOutputStream destination = new ByteArrayOutputStream();
                if (transfer.copyTo(destination) != expected.length) throw new AssertionError("Wrong backup length");
                copied = destination.toByteArray();
            }
            if (!MessageDigest.isEqual(sha(expected), sha(copied))) throw new AssertionError("Changed backup bytes");
            if (directory.list().length != 0) throw new AssertionError("Staged backup was not removed");
            try (BackupTransfer interrupted = new BackupTransfer(directory)) {
                interrupted.append("{\"unfinished\":");
            }
            if (directory.list().length != 0) throw new AssertionError("Interrupted backup was not removed");
            try (BackupTransfer tooLargeChunk = new BackupTransfer(directory)) {
                try {
                    tooLargeChunk.append("x".repeat(32_769));
                    throw new AssertionError("Oversized bridge chunk was accepted");
                } catch (IOException expectedFailure) {
                    // The transfer stays bounded before it reaches the file.
                }
            }
            System.out.println("PASS: 20 synthetic photos copied exactly and failed staging cleaned up");
        } finally {
            directory.delete();
        }
    }

    private static byte[] buildExpected() {
        String photo = "A".repeat(600_000);
        StringBuilder json = new StringBuilder("{\"version\":2,\"captures\":[");
        for (int index = 0; index < 20; index++) {
            if (index != 0) json.append(',');
            json.append("{\"id\":\"photo-").append(index).append("\",\"image\":\"data:image/jpeg;base64,")
                    .append(photo).append("\"}");
        }
        return json.append("]}").toString().getBytes(StandardCharsets.UTF_8);
    }

    private static byte[] sha(byte[] bytes) throws Exception {
        return MessageDigest.getInstance("SHA-256").digest(bytes);
    }
}
