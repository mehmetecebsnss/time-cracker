# 🚀 PersonalOS Başlatma Kılavuzu

## Hızlı Başlangıç

### ⚡ Development Mode (Hemen Başla)

**Windows'ta tek tıkla:**
```
PersonalOS.bat dosyasına çift tıkla
```

**VEYA Terminal'de:**
```bash
npm run dev
```

Electron penceresi otomatik açılır! 🎉

---

## 🎯 Masaüstü Kısayolu Oluşturma

### Yöntem 1: Hızlı Kısayol (Development)

1. **`PersonalOS.bat` dosyasına sağ tıkla**
2. **"Kısayol oluştur"** seç
3. Kısayolu masaüstüne taşı
4. İsteğe bağlı: Sağ tık → Özellikler → Simgeyi değiştir

✅ **Artık masaüstünden tek tıkla başlatabilirsiniz!**

---

### Yöntem 2: Production Build (Asıl Uygulama)

**Gerçek bir Windows uygulaması olarak yüklemek için:**

#### Adım 1: Build Et
```bash
build-production.bat
```
VEYA
```bash
npm run build
npm run build:electron
```

#### Adım 2: Yükle
1. `build` klasöründe **PersonalOS Setup.exe** bulunur
2. Setup'ı çalıştır
3. Kurulum wizard'ı takip et:
   - ✅ Masaüstü kısayolu oluştur
   - ✅ Başlat menüsüne ekle
   - Kurulum yerini seç

#### Adım 3: Kullan!
- Masaüstü kısayolundan aç
- VEYA Başlat menüsünden "PersonalOS" ara
- Normal bir Windows programı gibi çalışır! 🎉

---

## 📁 Veri Konumu

Tüm verileriniz burada saklanır:
```
C:\Users\[Kullanıcı]\AppData\Roaming\personalos\time-os-data.json
```

**Bu dosya:**
- ✅ Otomatik kaydedilir
- ✅ Program kapanınca güvende
- ✅ Yedeklenebilir (kopyala-yapıştır)
- ✅ İnsan tarafından okunabilir JSON formatında

---

## 🎨 İkon Değiştirme (Opsiyonel)

Kendi simgenizi eklemek için:

1. **512x512 PNG simge oluştur**
   - Online araçlar: Canva, Figma, Photopea
   - VEYA hazır icon indir: flaticon.com

2. **Formatları dönüştür:**
   - PNG → ICO: https://www.icoconverter.com/
   - PNG → ICNS (Mac): https://cloudconvert.com/

3. **Dosyaları yerleştir:**
   ```
   assets/
   ├── icon.ico   (Windows)
   ├── icon.icns  (macOS)
   └── icon.png   (Linux)
   ```

4. **Yeniden build et:**
   ```bash
   npm run build:electron
   ```

---

## 🔄 Güncelleme

### Development Version
```bash
git pull
npm install
PersonalOS.bat
```

### Production Version
1. Yeni build yap: `build-production.bat`
2. Eski programı kaldır
3. Yeni setup'ı yükle

---

## 📊 Sistem Gereksinimleri

### Minimum
- Windows 10 veya üzeri
- 4 GB RAM
- 500 MB boş disk alanı
- Node.js 18+ (sadece development)

### Önerilen
- Windows 11
- 8 GB RAM
- SSD

---

## 🐛 Sorun Giderme

### "PersonalOS.bat çalışmıyor"
```bash
# Önce bağımlılıkları yükle
npm install
# Sonra tekrar dene
PersonalOS.bat
```

### "Port 5173 kullanılıyor"
```bash
# Task Manager'dan node.exe'yi kapat
# VEYA terminal'de:
netstat -ano | findstr :5173
taskkill /PID [PID_NO] /F
```

### "Build başarısız"
```bash
# node_modules temizle
rmdir /s /q node_modules
npm install
npm run build:electron
```

### "Data kayboldu"
Yedek dosyanız varsa:
1. `C:\Users\[Kullanıcı]\AppData\Roaming\personalos\` klasörüne git
2. `time-os-data.json` dosyasını yedekle
3. Eski yedekle değiştir

---

## 💡 Kullanım İpuçları

1. **İlk açılış** - Kurulum birkaç saniye sürebilir
2. **Otomatik güncelleme** - Development mode'da hot-reload aktif
3. **Veri güvenliği** - Düzenli export yapın (sol alt köşe)
4. **Performans** - RAM kullanımı ~150MB (normal)
5. **Arka plan** - Pencereyi kapatınca program kapanır

---

## 🎉 Başarılı Kurulum!

Artık PersonalOS kullanıma hazır:
- ✅ Tek tıkla açılıyor
- ✅ Data bilgisayara kaydediliyor
- ✅ Gerçek bir desktop app
- ✅ Kısayol oluşturulabilir
- ✅ Windows programı gibi çalışıyor

**Zaman takibine başlayabilirsiniz! ⏰**

---

## 📞 Destek

Sorun mu yaşıyorsunuz?
1. `TROUBLESHOOTING.md` dosyasını okuyun
2. `USAGE.md` dosyasında kullanım detayları
3. Console'da hata mesajlarını kontrol edin (F12)
