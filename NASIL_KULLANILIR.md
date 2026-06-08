# PersonalOS - Nasıl Kullanılır

## 🚀 İlk Kurulum (Bir Kere)

**setup.bat**'ı çift tıklayın
- Tüm bağımlılıkları yükler
- İlk build'i alır
- Masaüstüne kısayol oluşturur
- Otomatik başlatır

**Süre:** 2-3 dakika

---

## 📱 Normal Kullanım (Her Gün)

**Masaüstündeki "PersonalOS" kısayolunu** çift tıklayın
- Her açılışta otomatik güncellenir
- Verileriniz korunur
- En son değişiklikleri gösterir

---

## 🔄 Manuel Güncelleme

### Hızlı Güncelleme (Önerilen)
**quick-update.bat**'ı çift tıklayın
- Cache temizler
- Güncel kodu çalıştırır
- 30 saniyede hazır

### Tam Güncelleme
**update.bat**'ı çift tıklayın
- Yeni .exe build'i alır
- Installer oluşturur
- Klasik uygulama gibi yüklersiniz

---

## 📂 Dosyalar Ne İşe Yarar?

| Dosya | Açıklama |
|-------|----------|
| **setup.bat** | İlk kurulum (bir kere) |
| **PersonalOS.bat** | Uygulamayı başlatır (her gün kullanın) |
| **quick-update.bat** | Hızlı güncelleme (30 saniye) |
| **update.bat** | Tam build + installer (5 dakika) |
| **create-shortcut.bat** | Masaüstüne kısayol ekler |

---

## 💾 Verilerim Nerede?

Veritabanınız güvenli bir yerde:
```
C:\Users\[KullaniciAdi]\AppData\Roaming\PersonalOS\personalos.db
```

**Güncellemeler verileri silmez!** Cache temizlenir, veriler korunur.

---

## ❓ Sorun Giderme

### "Undo/Redo butonları görünmüyor"
1. Tüm Electron pencerelerini kapatın
2. **quick-update.bat** çalıştırın
3. PersonalOS'u açın

### "Build başarısız"
1. Bilgisayarı yeniden başlatın
2. **setup.bat**'ı tekrar çalıştırın

### "Eski sürüm açılıyor"
- **PersonalOS.bat** her açılışta cache temizler
- Masaüstü kısayolunu kullanın (eski .exe'yi değil)

---

## 🎯 Önerilen Kullanım

1. **İlk kez:** `setup.bat` çalıştır
2. **Her gün:** Masaüstündeki kısayolu kullan
3. **Yeni özellik gelince:** `quick-update.bat` çalıştır

Hepsi bu kadar! 🚀
