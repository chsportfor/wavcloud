package org.duckdns.wavcloud

import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class StreamUrlsTest {
    private val base = "https://wavcloud.duckdns.org/api/stream/"

    @Test
    fun onlyTokenChangesKeepThePlayingItem() {
        assertTrue(StreamUrls.differOnlyByToken("${base}a?token=old", "${base}a?token=new"))
        assertFalse(StreamUrls.differOnlyByToken("${base}a?token=old", "${base}a?token=old"))
        assertFalse(StreamUrls.differOnlyByToken("${base}a?token=old", "${base}b?token=new"))
        assertFalse(StreamUrls.differOnlyByToken("${base}a?token=old", "file:///offline/a.audio"))
    }
}
