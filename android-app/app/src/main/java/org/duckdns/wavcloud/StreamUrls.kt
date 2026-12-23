package org.duckdns.wavcloud

internal object StreamUrls {
    private val token = Regex("([?&]token=)[^&#]*")

    /** True when both URLs name the same stream but were issued with different login tokens. */
    fun differOnlyByToken(current: String, next: String): Boolean =
        current != next && token.replace(current, "$1") == token.replace(next, "$1")
}
