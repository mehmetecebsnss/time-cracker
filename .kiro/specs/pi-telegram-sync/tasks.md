# Uygulama Planı: pi-telegram-sync

## Genel Bakış

Bu plan, PersonalOS Electron uygulamasına Raspberry Pi backend ve Telegram Bot entegrasyonunu eklemek için gereken kodlama görevlerini sıralı adımlar hâlinde tanımlar.

Uygulama öncelik sırası:
1. Electron JSON → SQLite geçişi (temel katman; her şey buna bağımlı)
2. `personalos-server` repo kurulumu (Express + SQLite şeması)
3. REST API uç noktaları ve Auth middleware
4. Sync API uç noktaları (`/sync/push`, `/sync/pull`)
5. SyncService (Electron tarafı)
6. Telegram Bot (komutlar, erişim kontrolü)
7. UI sync durum göstergesi
8. Kurulum betikleri (`install.sh` + systemd)

Tüm JavaScript/Node.js kodları için `better-sqlite3`, `express`, `node-telegram-bot-api` ve `fast-check` (testler için) kütüphaneleri kullanılır.

---

## Görevler

- [x] 1. Electron — SQLite Veri Katmanı Kurulumu
  - [x] 1.1 `electron/database.js` dosyasını oluştur: `better-sqlite3` bağlantısı, şema init ve migration
    - `electron/` klasörüne `database.js` ekle
    - `better-sqlite3` bağımlılığını `electron/package.json`'a ekle
    - `tasks`, `weeks`, `sessions`, `sync_state` tablolarını oluşturan `initSchema()` fonksiyonunu yaz
    - Her tabloya `updated_at TEXT NOT NULL` sütunu ekle; `sessions` tablosuna `source TEXT NOT NULL DEFAULT 'electron'` ekle
    - `electron/migrations/001_initial.sql` dosyasını oluştur (design.md §Veri Modelleri'ndeki şema)
    - Uygulama başlangıcında mevcut `time-os-data.json` dosyasını tespit edip SQLite'a aktaran `migrateFromJSON(db, jsonPath)` fonksiyonunu yaz
    - _Gereksinimler: 7.1, 7.3, 9.4_

  - [ ]* 1.2 `database.js` için birim testleri yaz
    - In-memory SQLite ile `initSchema()` testleri: tüm tablolar oluşturuldu, `updated_at` sütunları mevcut, `sync_state` tablosu mevcut
    - JSON → SQLite migration: kayıt sayıları eşleşiyor, `updated_at` dolduruluyor
    - _Gereksinimler: 7.1, 7.3_

- [x] 2. Electron — `main.js` JSON'dan SQLite'a Geçiş
  - [x] 2.1 `electron/main.js`'i `better-sqlite3` kullanacak şekilde yeniden yaz
    - `fs`/JSON tabanlı `loadDatabase()` ve `saveDatabase()` fonksiyonlarını kaldır
    - `database.js` modülünü içe aktar; `app.whenReady()` içinde `initSchema()` ve `migrateFromJSON()` çağır
    - Tüm IPC handler'larını (`tasks:*`, `weeks:*`, `sessions:*`, `analytics:*`) SQL sorgularına taşı
    - Her yazma işleminde `updated_at = new Date().toISOString()` otomatik olarak ayarla
    - Hafta kontrolü için `weeks:getCurrent` handler'ını pazartesi başlangıçlı sorgu ile güncelle
    - _Gereksinimler: 7.1, 7.2, 3.3, 9.1_

  - [ ]* 2.2 `updated_at` monotonluğu için özellik testi yaz (Özellik 7)
    - **Özellik 7: updated_at Monotonluğu**
    - `fast-check` ile rastgele başlangıç `updated_at` + güncelleme dizisi üret
    - Her güncellemeden sonra yeni `updated_at > önceki updated_at` olduğunu doğrula
    - **Doğrular: Gereksinimler 3.6, 7.2**

  - [ ]* 2.3 Şema round-trip uyumu için özellik testi yaz (Özellik 9)
    - **Özellik 9: Şema Round-Trip Uyumu**
    - `fast-check` ile rastgele geçerli `Task`, `Week`, `Session` nesneleri üret
    - In-memory SQLite'a insert et → SELECT ile geri oku
    - Tüm alanların (id, tarih string'leri, sayısal değerler, null'lar) değişmediğini doğrula
    - **Doğrular: Gereksinimler 7.1, 7.2, 7.3**

- [ ] 3. Kontrol Noktası — Electron SQLite Geçişi
  - Tüm testlerin geçtiğinden emin ol. Mevcut Electron uygulaması JSON yerine SQLite ile sorunsuz açılıyor olmalı. Sorularınız varsa kullanıcıya danışın.

- [ ] 4. `personalos-server` — Repo ve Temel Yapı Kurulumu
  - [ ] 4.1 `personalos-server/` klasör iskeletini ve `package.json`'ı oluştur
    - `personalos-server/` altında design.md §1.1'deki dizin yapısını oluştur
    - `package.json`'a bağımlılıkları ekle: `express`, `better-sqlite3`, `node-telegram-bot-api`, `dotenv`, `uuid`
    - `package.json`'a geliştirici bağımlılıklarını ekle: `jest`, `supertest`, `fast-check`
    - `.env.example` dosyasını oluştur (design.md §.env Dosyası Yapısı)
    - `.gitignore` dosyasını oluştur (`.env`, `data/`, `logs/`, `node_modules/`)
    - `README.md` iskeletini oluştur
    - _Gereksinimler: 1.6_

  - [ ] 4.2 `src/db/database.js` ve `src/db/migrations/001_initial.sql` dosyalarını oluştur
    - Electron'dakiyle özdeş SQLite şemasını Pi tarafı için oluştur
    - `initDatabase(dbPath)` fonksiyonunu yaz: `DB_PATH` ortam değişkeninden yolu al, veri klasörünü oluştur, şemayı uygula
    - DB init başarısız olursa `process.exit(1)` + log (design.md §Hata Yönetimi Pi tarafı)
    - `sync_state` tablosunu ekle
    - _Gereksinimler: 2.7, 2.8, 7.1, 9.4_

  - [ ] 4.3 `src/utils/logger.js` dosyasını oluştur
    - Zaman damgası + hata türü içeren log formatı: `[ISO8601] [LEVEL] message`
    - `API_SECRET` ve `TELEGRAM_BOT_TOKEN` değerlerini log satırlarından otomatik maskele
    - `systemd journal` ile uyumlu `stdout`/`stderr` çıktısı
    - _Gereksinimler: 4.3, 8.5, 9.2, 9.3, 9.5_

  - [ ] 4.4 `src/utils/timeHelpers.js` dosyasını oluştur
    - `calcDurationMinutes(startISO, endISO)`: iki ISO 8601 string arasındaki dakika farkını hesapla
    - `getWeekBounds(date)`: pazartesi başlangıçlı hafta başı/sonu ISO 8601 string'lerini döndür
    - `formatDuration(minutes)`: dakikayı insan okunabilir formata dönüştür (ör. "1s 23d")
    - _Gereksinimler: 5.3, 5.6_

  - [ ]* 4.5 `timeHelpers.js` için birim testleri yaz
    - `calcDurationMinutes`: gece yarısı geçiş, sıfır süre, negatif koruma kenar durumları
    - `getWeekBounds`: pazartesi/pazar sınır değerleri
    - _Gereksinimler: 5.3, 5.6_

- [ ] 5. `personalos-server` — Auth Middleware ve Express App
  - [ ] 5.1 `src/middleware/auth.js` dosyasını oluştur
    - design.md §1.3'teki `requireAuth(req, res, next)` fonksiyonunu implement et
    - `Authorization: Bearer <token>` başlığını doğrula
    - Geçersiz/eksik token → HTTP 401 + `{ error: 'Unauthorized' }` + logger kaydı
    - _Gereksinimler: 8.2, 8.3, 8.4_

  - [ ]* 5.2 Bearer token reddi için özellik testi yaz (Özellik 5)
    - **Özellik 5: Bearer Token Reddi**
    - `fast-check` ile `API_SECRET` dışında rastgele string tokenlar üret
    - Auth gerektiren tüm endpoint'lere bu tokenlarla istek gönder
    - Her istekte HTTP 401 döndüğünü ve DB write count değişmediğini doğrula
    - **Doğrular: Gereksinimler 8.2, 8.3, 8.4**

  - [ ] 5.3 `src/index.js` giriş noktasını oluştur
    - `dotenv` yükleme, zorunlu ortam değişkeni kontrolü (`TELEGRAM_BOT_TOKEN`, `API_SECRET`); eksikse `process.exit(1)` + log
    - Express app init, JSON body parser, CORS (Tailscale dahili ağ için)
    - DB init (`initDatabase`), router'ları bağla, Bot'u başlat
    - `PORT` ortam değişkeninden dinle (varsayılan 3001)
    - _Gereksinimler: 1.4, 4.4, 9.4_

- [ ] 6. `personalos-server` — CRUD REST API Uç Noktaları
  - [ ] 6.1 `src/routes/health.js` ve `src/routes/tasks.js` dosyalarını oluştur
    - `GET /health`: `{ status: "ok", db: "connected", timestamp }` (auth gerektirmez)
    - `GET /tasks`: `is_active=1` olan görevleri listele
    - `POST /tasks`: yeni görev oluştur, `id`, `created_at`, `updated_at` otomatik ata
    - `PUT /tasks/:id`: görevi güncelle, `updated_at` = şimdiki zaman
    - `DELETE /tasks/:id`: soft delete (`is_active = 0`), `updated_at` = şimdiki zaman
    - Geçersiz body → HTTP 400 + açıklayıcı mesaj
    - _Gereksinimler: 2.1, 2.4, 2.5, 2.6_

  - [ ] 6.2 `src/routes/weeks.js` ve `src/routes/sessions.js` dosyalarını oluştur
    - `GET /weeks/current`: mevcut haftayı al veya oluştur (pazartesi başlangıçlı)
    - `GET /weeks`: tüm haftaları listele
    - `POST /weeks/:id/close`: haftayı kapat, `updated_at` güncelle
    - `GET /sessions`: query param `week_id` ile filtrele
    - `POST /sessions/start`: aktif oturum kontrolü → varsa HTTP 409; yoksa yeni oturum oluştur, `source` = 'telegram' veya 'electron'
    - `POST /sessions/stop`: aktif oturumu bul, `end_time` ve `duration_minutes` ayarla
    - Aktif oturum yokken `/stop` → HTTP 404 + mesaj
    - _Gereksinimler: 2.2, 2.3, 2.6, 6.1, 6.3_

  - [ ]* 6.3 Tek aktif oturum değişmezi için özellik testi yaz (Özellik 3)
    - **Özellik 3: Tek Aktif Oturum Değişmezi**
    - `fast-check` + `supertest` ile rastgele görev listesi ve ardışık `/sessions/start` istek dizileri üret
    - Her istek sonrasında `SELECT COUNT(*) WHERE end_time IS NULL` ≤ 1 olduğunu doğrula
    - **Doğrular: Gereksinimler 6.3**

- [ ] 7. `personalos-server` — Sync API Uç Noktaları
  - [ ] 7.1 `src/routes/sync.js` dosyasını oluştur: `POST /sync/push`
    - Request body'den `{ tasks, weeks, sessions, pushedAt }` al (design.md §Sync Delta Payload)
    - Her tablo için `last-write-wins` upsert yap: `updated_at` max değere sahip olan kazanır
    - `{ accepted, conflicts }` yanıtı döndür
    - Transaction kullan; SQLite hatası → rollback + HTTP 500 + log
    - _Gereksinimler: 3.2, 3.4, 7.2, 7.4_

  - [ ] 7.2 `src/routes/sync.js`'e `GET /sync/pull` ekle
    - `?since=<ISO8601>` query param al
    - `tasks`, `weeks`, `sessions` tablolarında `updated_at > since` sorgula
    - `{ tasks, weeks, sessions, pulledAt }` döndür
    - _Gereksinimler: 3.2, 7.4_

  - [ ]* 7.3 Sync delta round-trip bütünlüğü için özellik testi yaz (Özellik 1)
    - **Özellik 1: Sync Delta Round-Trip Bütünlüğü**
    - `fast-check` ile rastgele `Task`, `Week`, `Session` nesneleri üret
    - `POST /sync/push` ile Pi'ye gönder → `GET /sync/pull?since=0` ile geri al
    - Pi DB'de aynı `id` ile kayıt var; tüm alanlar değişmemiş olduğunu doğrula
    - **Doğrular: Gereksinimler 3.2, 6.2, 6.4, 7.2, 7.4**

  - [ ]* 7.4 Last-write-wins çakışma çözümü için özellik testi yaz (Özellik 2)
    - **Özellik 2: Last-Write-Wins Çakışma Çözümü**
    - `fast-check` ile aynı `id`, farklı `updated_at` değerlerine sahip iki kayıt versiyonu üret
    - İki versiyonu `POST /sync/push` ile gönder
    - Sonuçta kalan kaydın `updated_at = max(v1.updated_at, v2.updated_at)` olduğunu doğrula
    - **Doğrular: Gereksinimler 3.4**

- [ ] 8. Kontrol Noktası — Pi Sunucu REST API
  - Tüm testlerin geçtiğinden emin ol. `GET /health`, `GET /tasks`, sync push/pull uç noktaları çalışır durumda olmalı. Sorularınız varsa kullanıcıya danışın.

- [ ] 9. Electron — SyncService Modülü
  - [ ] 9.1 `electron/syncService.js` dosyasını oluştur: çekirdek sınıf ve metotlar
    - design.md §2.2'deki `SyncService` sınıfını implement et
    - `constructor(db, getSettings)`: db instance ve ayar getter'ı al
    - `start()`: `syncIntervalSeconds` ayarından interval oluştur (varsayılan 30s)
    - `stop()`: interval'ı temizle
    - `checkHealth(baseUrl)`: `GET /health`'e istek at, timeout = 5s
    - `getStatus()`: `{ connected, lastSync, retryCount }` döndür
    - _Gereksinimler: 3.1, 3.7_

  - [ ] 9.2 `SyncService.runSync()` metodunu implement et
    - `checkHealth` → erişilemezsem retry sayacı artır; 3 ardışık hata sonrası interval → 300s
    - `push()`: Electron DB'den `updated_at > last_sync` olan delta'yı çek, `POST /sync/push`'a gönder
    - `pull()`: `GET /sync/pull?since=<last_sync>`'ten delta al
    - `applyDelta(delta)`: last-write-wins upsert (her tablo için transaction)
    - Başarı sonrası `sync_state` tablosunda `last_sync_at` = şimdiki zaman
    - `mainWindow`'a `sync:status` event'i gönder
    - _Gereksinimler: 3.2, 3.4, 3.6, 3.8_

  - [ ] 9.3 `electron/main.js`'e sync IPC handler'larını ve ayar handler'larını ekle
    - `sync:getStatus` → `syncService.getStatus()` döndür
    - `sync:trigger` → `syncService.runSync()` tetikle
    - `settings:get` → `userData/settings.json` oku (varsayılan değerlerle)
    - `settings:set` → `userData/settings.json` yaz; `syncService` yeniden başlat
    - `app.whenReady()` içinde `SyncService` örneği oluştur ve `start()` çağır
    - _Gereksinimler: 3.1, 3.7, 3.8_

  - [ ] 9.4 `electron/preload.js`'e sync ve settings IPC köprülerini ekle
    - design.md §2.4'teki `sync` ve `settings` API'lerini `contextBridge`'e ekle
    - `sync.onStatus(cb)`: `sync:status` olayını dinle
    - _Gereksinimler: 3.5_

  - [ ]* 9.5 Offline yerel süreklilik için özellik testi yaz (Özellik 6)
    - **Özellik 6: Offline Yerel Süreklilik ve Geri Yükleme**
    - `checkHealth`'i daima hata döndürecek şekilde mock'la
    - `fast-check` ile rastgele CRUD işlemleri üret; her işlemin yerel SQLite'ta tamamlandığını doğrula
    - Mock'u kaldır → `runSync()` çalıştır → tüm yerel kayıtların Pi DB'de de mevcut olduğunu doğrula
    - **Doğrular: Gereksinimler 3.3, 9.1**

  - [ ]* 9.6 SyncService retry mantığı için birim testleri yaz
    - 0-2 hata → interval 30s; ≥3 ardışık hata → interval 300s olduğunu doğrula
    - Başarılı sync sonrası retry sayacı sıfırlanıyor
    - _Gereksinimler: 3.8_

- [ ] 10. `personalos-server` — Telegram Bot
  - [ ] 10.1 `src/bot/botHandler.js` dosyasını oluştur: bot init ve komut yönlendirme
    - `node-telegram-bot-api` ile polling modunda bot başlat
    - `TELEGRAM_BOT_TOKEN` eksikse `process.exit(1)` + log
    - `user_id` → `TELEGRAM_ALLOWED_USER_ID` doğrulaması yapan `checkAuth(msg)` yardımcısını yaz
    - Her komutu (`/start`, `/stop`, `/status`, `/tasks`, `/help`) ilgili handler'a yönlendir
    - `callback_query` olaylarını `callbackHandler.js`'e yönlendir
    - Her komutu ve bot yanıtını `logger` ile kaydet (token değerleri hariç)
    - _Gereksinimler: 4.1, 4.2, 4.3, 4.4, 5.7, 9.3_

  - [ ] 10.2 `src/bot/commands/start.js` ve `src/bot/callbackHandler.js` dosyalarını oluştur
    - `start.js`: `SELECT * FROM tasks WHERE is_active=1` → inline keyboard oluştur; her buton `task_id` içeren callback_data taşır
    - `callbackHandler.js`: callback_query al → aktif oturum var mı kontrol et → varsa uyarı mesajı; yoksa `POST /sessions/start` eşdeğeri DB insert → onay mesajı (görev adı + başlangıç saati)
    - 0 görev durumunu yönet
    - _Gereksinimler: 5.1, 5.2, 6.1, 6.3_

  - [ ] 10.3 `src/bot/commands/stop.js` ve `src/bot/commands/status.js` dosyalarını oluştur
    - `stop.js`: aktif oturum (`end_time IS NULL`) var mı? → Varsa durdur, `duration_minutes` hesapla, kullanıcıya bildir; yoksa "aktif oturum yok" mesajı
    - `status.js`: aktif oturum varsa görev adı + `formatDuration(geçen süre)` göster; yoksa "oturum yok" mesajı
    - _Gereksinimler: 5.3, 5.4, 5.5_

  - [ ] 10.4 `src/bot/commands/tasks.js` ve `src/bot/commands/help.js` dosyalarını oluştur
    - `tasks.js`: o haftaki aktif görevleri listele; her görev için `actual_minutes / weekly_target_minutes * 100` ilerleme yüzdesini hesapla ve göster
    - `help.js`: tüm komutları ve açıklamalarını listeleyen statik mesaj
    - _Gereksinimler: 5.6, 5.7_

  - [ ]* 10.5 Telegram erişim reddi için özellik testi yaz (Özellik 4)
    - **Özellik 4: Telegram Komut Erişim Reddi**
    - `fast-check` ile `TELEGRAM_ALLOWED_USER_ID` dışında rastgele `user_id` değerleri üret
    - Tüm bot komutlarını bu `user_id` ile mock Telegram event'leri olarak gönder
    - Her komut sonrası DB write count değişmediğini doğrula
    - **Doğrular: Gereksinimler 4.1, 4.2**

  - [ ]* 10.6 Telegram bot komut-yanıt doğruluğu için özellik testi yaz (Özellik 8)
    - **Özellik 8: Telegram Bot Komut-Yanıt Doğruluğu**
    - `fast-check` ile rastgele aktif görev listesi + haftalık oturum verisi üret
    - `/start` yanıtının tüm aktif görevleri içerdiğini doğrula
    - `/tasks` yanıtının her görev için `actual/target*100` değerini doğru gösterdiğini doğrula
    - `/status` yanıtının aktif oturum görev adı ve geçen süreyi içerdiğini doğrula
    - `/stop` yanıtının doğru süreyi raporladığını doğrula
    - **Doğrular: Gereksinimler 5.1, 5.2, 5.3, 5.5, 5.6**

- [ ] 11. Kontrol Noktası — Telegram Bot
  - Tüm testlerin geçtiğinden emin ol. `/start`, `/stop`, `/status`, `/tasks`, `/help` komutları çalışır durumda olmalı; yetkisiz kullanıcı reddedilmeli. Sorularınız varsa kullanıcıya danışın.

- [ ] 12. Electron — UI Sync Durum Göstergesi
  - [ ] 12.1 `src/components/WeekHeader.tsx` bileşenine sync durum göstergesini ekle
    - `window.electronAPI.sync.getStatus()` ile durum al
    - `window.electronAPI.sync.onStatus(cb)` ile gerçek zamanlı güncellemeleri dinle
    - Bağlı (yeşil ●), bağlantı kesildi (kırmızı ●), senkronize ediliyor (sarı ◌ dönen) göstergelerini render et
    - "son sync: HH:MM" zaman bilgisini göster
    - _Gereksinimler: 3.5_

  - [ ] 12.2 `src/types/index.ts` dosyasını güncelle
    - `ElectronAPI` interface'ine `sync` ve `settings` API'lerini ekle
    - `SyncStatus` interface'ini tanımla: `{ connected: boolean; lastSync: string | null; retryCount: number }`
    - `SyncSettings` interface'ini tanımla: `{ piBaseUrl: string; apiSecret: string; syncIntervalSeconds: number; syncEnabled: boolean }`
    - _Gereksinimler: 3.5, 3.7_

- [ ] 13. `personalos-server` — Güvenlik: Hata Loglama ve Gizli Bilgi Koruması
  - [ ] 13.1 `src/utils/logger.js`'in gizli bilgi maskeleme özelliğini doğrula ve tamamla
    - `API_SECRET` ve `TELEGRAM_BOT_TOKEN` değerlerinin tüm log satırlarından filtrelendiğini doğrula
    - Log formatının `systemd journal` (`journalctl -u personalos-server`) ile uyumlu olduğunu kontrol et
    - `logger.js`'i tüm route handler ve bot komutlarında tutarlı biçimde kullan
    - _Gereksinimler: 4.3, 8.5, 9.2, 9.3, 9.5_

  - [ ]* 13.2 Hata loglama kapsamı ve güvenliği için özellik testi yaz (Özellik 10)
    - **Özellik 10: Hata Loglama Kapsamı ve Güvenliği**
    - `fast-check` ile rastgele hata türleri ve bot komutları üret
    - Her log satırının timestamp + hata türü içerdiğini doğrula
    - Hiçbir log satırının `API_SECRET` veya `TELEGRAM_BOT_TOKEN` değerlerini içermediğini doğrula
    - **Doğrular: Gereksinimler 9.2, 9.3, 8.5, 4.3**

- [ ] 14. `personalos-server` — Kurulum Betikleri ve systemd
  - [ ] 14.1 `personalos-server.service` systemd unit dosyasını oluştur
    - design.md §1.4'teki içerikle `personalos-server.service` dosyasını yaz
    - `EnvironmentFile`, `ExecStart`, `Restart=on-failure`, `StandardOutput=journal` yapılandırmalarını dahil et
    - _Gereksinimler: 1.3, 9.5_

  - [ ] 14.2 `install.sh` kurulum betiğini oluştur
    - `node` ve `npm` varlığını kontrol et; yoksa anlaşılır hata mesajı ile çık (exit 1)
    - Repo'yu klonla veya mevcut dizini kullan
    - `npm install` çalıştır
    - `data/` ve `logs/` klasörlerini oluştur
    - `.env` dosyası yoksa `.env.example`'dan kopyala ve kullanıcıya düzenlemesi için uyar
    - systemd unit dosyasını `/etc/systemd/system/` konumuna kopyala
    - `systemctl daemon-reload && systemctl enable personalos-server && systemctl start personalos-server`
    - _Gereksinimler: 1.1, 1.2, 1.3, 1.4, 1.5_

- [ ] 15. Entegrasyon Testleri ve Son Kontrol Noktası
  - [ ]* 15.1 Pi sunucu tam akış entegrasyon testi yaz
    - Gerçek SQLite ile: `POST /sessions/start` → `POST /sessions/stop` → `GET /sync/pull` akışını test et
    - Migration entegrasyon testi: JSON verisi → SQLite aktarım → kayıt sayıları ve alan değerleri eşleşiyor
    - _Gereksinimler: 6.1, 6.2, 3.2_

  - [ ]* 15.2 Electron + Pi HTTP push/pull döngüsü entegrasyon testi yaz
    - Test ortamında gerçek HTTP ile SyncService push → Pi upsert → pull → Electron upsert akışını test et
    - Bağlantı kopma ve yeniden bağlanma senaryosunu test et
    - _Gereksinimler: 3.2, 3.3, 3.6, 9.1_

  - [ ]* 15.3 Telegram Bot uçtan uca akış entegrasyon testi yaz (mock Telegram API ile)
    - `/start` → inline keyboard callback → `/stop` → `/status` akışını test et
    - Yetkisiz kullanıcı tüm komutlarda DB'yi değiştirmiyor
    - _Gereksinimler: 5.1, 5.2, 5.3, 5.5, 6.1, 4.1_

  - [ ] 15.4 Son kontrol noktası
    - Tüm testlerin geçtiğinden emin ol. Electron + Pi senkronizasyonu, Telegram bot komutları ve UI göstergesi entegre olarak çalışmalı. Sorularınız varsa kullanıcıya danışın.

---

## Notlar

- `*` ile işaretli görevler isteğe bağlıdır; hızlı MVP için atlanabilir
- Her görev, izlenebilirlik için ilgili gereksinimler referans alır
- Özellik tabanlı testler `fast-check` kütüphanesi ile yazılır; minimum 100 iterasyon
- Bağımlılık sırası: Görev 1-3 (SQLite) → Görev 4-8 (Pi API) → Görev 9 (Sync) → Görev 10-11 (Bot) → Görev 12 (UI) → Görev 13-14 (Güvenlik + Kurulum) → Görev 15 (Entegrasyon)
- `personalos-server` bağımsız bir GitHub repo olarak barındırılır; mevcut Electron reposu değiştirilmez (sadece `electron/` ve `src/` klasörleri güncellenir)
