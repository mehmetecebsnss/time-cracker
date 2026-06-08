# 🚀 Kullanım Kılavuzu

## Hızlı Başlangıç

### Tarayıcıda Kullan (Önerilen - Hemen Başla!)

1. **Sunucuyu başlat:**
   ```bash
   npm run dev
   ```
   VEYA `start-time-os.bat` dosyasına çift tıkla

2. **Tarayıcıyı aç:**
   - http://localhost:5173 adresine git
   - Data otomatik olarak tarayıcıda kaydedilir (LocalStorage)

3. **Kullanmaya başla!** ✅

---

## ✨ Özellikler

### ✏️ Task Düzenleme
- Her task'ın altında **"✏️ Edit"** butonu
- İsim, kategori, hedefler, renk, pomodoro uzunluğu değiştirilebilir

### 💾 Veri Kalıcılığı
- **Otomatik kayıt**: Her işlem LocalStorage'a kaydedilir
- **Sayfa yenilense de data kaybolmaz**
- Tarayıcı cache'i temizlemediğin sürece data kalıcı

### 📤 Veri Yönetimi
Sol altta **Data Management** paneli:
- **Export**: JSON dosyası olarak yedekle
- **Import**: Yedek dosyadan geri yükle
- **Clear**: Tüm datayı sil

---

## 📋 Kullanım Adımları

### 1. Task Oluştur
```
1. "+ New Task" butonuna tıkla
2. İsim: "Deep Work"
3. Kategori: "Work"
4. Haftalık hedef: 10 saat
5. Minimum gerekli: 5 saat
6. Renk seç
7. Pomodoro süresi: 25 dakika
8. "Create Task"
```

### 2. Session Başlat
```
1. Task ismene tıkla
2. Timer otomatik başlar (25 dakika)
3. Çalışmaya devam et
4. Süre bitince ses ile uyarı
```

### 3. Session Bitir
```
1. "Stop" butonuna tıkla
2. Odaklanma puanı ver (1-5)
3. İsteğe bağlı not ekle
4. "Save Session"
5. Progress bar güncellenir
```

### 4. Task Düzenle
```
1. Task altındaki "✏️ Edit" butonuna tıkla
2. Değişiklikleri yap
3. "Save Changes"
```

### 5. Hafta Kapat (Pazar)
```
1. "Close Week" butonu görünür
2. Haftalık özet açılır
3. Tüm task performansını gör
4. "Close Week & Start Fresh"
5. Yeni hafta otomatik başlar
```

---

## 🎨 Görsel Göstergeler

### Progress Bar Renkleri
- 🔴 **Kırmızı**: Minimum hedefe ulaşılmadı
- 🎨 **Task rengi**: Minimum geçildi, hedefe gidiliyor
- 📊 **Sarı çizgi**: Minimum threshold

### Örnek Progress
```
Task: Deep Work
Hedef: 10 saat (600 dakika)
Minimum: 5 saat (300 dakika)

0-5 saat   → Kırmızı bar
5-10 saat  → Mavi bar (task rengin)
10+ saat   → Bar dolu, %100+
```

---

## 💾 Veri Yedekleme

### Manuel Yedekleme
```
1. Sol alttaki "📤 Export Data" butonuna tıkla
2. JSON dosyası indirilir
3. Güvenli bir yere kaydet
```

### Yedekten Geri Yükleme
```
1. "📥 Import Data" butonuna tıkla
2. JSON dosyasını seç
3. Data yüklenir, sayfa yenilenir
```

### Otomatik Yedekleme Önerisi
- Haftada bir export yap
- Buluta yükle (Google Drive, Dropbox)
- Dosya adı: `time-os-backup-YYYY-MM-DD.json`

---

## 🔧 Sorun Giderme

### "Data kaydedilmiyor"
- Tarayıcı gizli modda olabilir
- Çözüm: Normal pencerede aç

### "Sayfa yenilenince sıfırlanıyor"
- Cache temizlendi
- Çözüm: Export/Import kullan

### "Port 5173 kullanılıyor"
```bash
# Task Manager'dan node.exe'yi kapat
# VEYA farklı port kullan (vite.config.ts)
```

### "Electron çalışmıyor"
- SQLite sorunu var
- Çözüm: Tarayıcıda kullan (önerilen)

---

## ⌨️ Kısayol Oluşturma

### Windows Masaüstü Kısayolu

1. **`start-time-os.bat` dosyasına sağ tıkla**
2. **"Kısayol oluştur"** seç
3. Kısayolu masaüstüne taşı
4. İsteğe bağlı: Simge değiştir

### Artık tek tıkla başlatabilirsin! 🎉

---

## 📊 Data Formatı

### LocalStorage Keys
```javascript
'time-os-tasks'     // Task listesi
'time-os-weeks'     // Hafta kayıtları
'time-os-sessions'  // Session geçmişi
```

### Export Format
```json
{
  "tasks": "[...]",
  "weeks": "[...]",
  "sessions": "[...]",
  "exportDate": "2026-06-07T21:00:00.000Z"
}
```

---

## 🎯 İpuçları

1. **Gerçekçi hedefler koy** - Küçük başla, sonra artır
2. **Kategorileri kullan** - Work, Personal, Study ayır
3. **Odaklanma puanını dürüst ver** - Kendini aldatma
4. **Haftalık özet kontrol et** - Hangi günler iyi geçti?
5. **Düzenli export yap** - Haftada 1, güvenli yerde tut

---

## 📱 Mobil Kullanım

Tarayıcı tabanlı olduğu için **mobil cihazda da çalışır**:
```
1. Bilgisayarda `npm run dev` çalıştır
2. Terminal'de "Network: use --host to expose" satırına bak
3. Mobil tarayıcıda: http://[BİLGİSAYAR-IP]:5173
```

---

## 🚀 Production Build (Gelecek)

SQLite sorunu çözülünce:
```bash
npm run build
npm run build:electron
```

`build/` klasöründe `.exe` oluşur - tek başına çalışır!

---

**Şu an için tarayıcı versiyonunu kullan - tam fonksiyonel! ⏰✨**
