package com.example

import android.app.Application
import coil.ImageLoader
import coil.ImageLoaderFactory
import com.example.image.HeifAvifDecoder

class SainiwalaaApplication : Application(), ImageLoaderFactory {
    override fun newImageLoader(): ImageLoader {
        return ImageLoader.Builder(this)
            .components {
                add(HeifAvifDecoder.Factory())
            }
            .crossfade(true)
            .build()
    }
}
