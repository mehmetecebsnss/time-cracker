# 🚀 Windows'ta Tek Tıkla Başlatma

## Adım 1: Kısayol Oluştur

1. **`start-time-os.bat`** dosyasına **sağ tıkla**
2. **"Kısayol oluştur"** seç
3. Kısayolu masaüstüne taşı

## Adım 2: İkon Değiştir (Opsiyonel)

1. Kısayola **sağ tıkla** → **Özellikler**
2. **"Simgeyi değiştir..."** butonuna tıkla
3. İstediğin bir simgeyi seç (Windows'un kendi simgeleri: `%SystemRoot%\System32\shell32.dll`)

## Adım 3: Kullan!

Artık tek tıkla Time OS başlatılacak! ⏰

---

## Alternatif: Production Build (Daha Hızlı)

### Build Et:
```bash
npm run build
npm run build:electron
```

### Çalıştır:
`build/` klasöründe `.exe` dosyası oluşacak - bunu kullan!

---

## Sorun Giderme

### "npm: komut bulunamadı"
- Node.js PATH'e eklenmemiş
- Çözüm: Node.js'i yeniden kur veya PATH'i düzenle

### Port zaten kullanılıyor
- Başka bir instance çalışıyor olabilir
- Çözüm: Task Manager'dan node.exe'yi kapat

### Electron hata veriyor
- `node_modules` klasörünü sil
- `npm install` yeniden çalıştır
