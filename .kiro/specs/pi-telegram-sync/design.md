# Tasarım Dokümanı — pi-telegram-sync

## Genel Bakış

Bu tasarım, PersonalOS Electron uygulamasını Raspberry Pi üzerinde çalışan bir backend sunucu ve Telegram Bot ile entegre etmeyi tanımlar.

Temel mimari ilke **offline-first** yaklaşımıdır: Electron uygulaması mevcut JSON tabanlı veri katmanından SQLite'a geçer ve internet/ağ bağlantısı olmadan tam işlevselliğini korur. Pi çevrimiçi olduğunda `SyncService` iki veritabanını `updated_at` zaman damgası kullanarak otomatik olarak birleştirir. Telegram Botu, Pi üzerinde çalışarak kullanıcının masaüstü uygulamasını açmadan görev yönetimi yapmasını sağlar.

### Mimari Kararlar ve Gerekçeleri

| Karar | Seçim | Gerekçe |
|---|---|---|
| Electron veri katmanı | JSON → SQLite (better-sqlite3) | Sync için `updated_at` sorguları, atomik yazma, şema yönetimi |
| Pi ağ erişimi | Tailscale VPN | Statik IP gerekmez, NAT traversal, şifreli tünel |
| Sync stratejisi | Push + Pull, last-write-wins | Tek kullanıcı senaryosu için yeterli basitlik |
| Telegram kütüphanesi | node-telegram-bot-api | Polling modu, kurulumu basit, Pi kaynak tüketimi düşük |
| Pi veritabanı | SQLite (better-sqlite3) | Electron ile aynı kütüphane, şema uyumu kolay |
| API güvenlik | Bearer token + Tailscale | Çift katman; Tailscale ağ seviyesi, token uygulama seviyesi |

---

## Mimari

### Üst Düzey Bileşen Diyagramı

```mermaid
graph TB
    subgraph "Masaüstü (PersonalOS Electron)"
        UI[React UI]
        IPC[IPC Bridge / preload.js]
        MAIN[electron/main.js]
        SQLITE_E[(SQLite\ntime-os.db)]
        SYNC[SyncService]
    end

    subgraph "Raspberry Pi (personalos-server)"
        API[Express REST API]
        BOT[Telegram Bot Handler]
        SQLITE_P[(SQLite\npersonalos.db)]
        AUTH[Auth Middleware]
    end

    subgraph "Dış Servisler"
        TG[Telegram API]
        TS[Tailscale VPN]
    end

    UI -->|electronAPI.*| IPC
    IPC -->|ipcRenderer.invoke| MAIN
    MAIN -->|better-sqlite3| SQLITE_E
    MAIN -->|tetikle| SYNC
    SYNC -->|HTTP + Bearer| TS
    TS -->|iletir| API
    API -->|better-sqlite3| SQLITE_P
    BOT -->|better-sqlite3| SQLITE_P
    BOT <-->|polling| TG
    API --> AUTH
    AUTH -->|401| API
```

### Sync Akış Diyagramı

```mermaid
sequenceDiagram
    participant E as Electron
    participant S as SyncService
    participant P as Pi API
    participant DB_E as SQLite (Electron)
    participant DB_P as SQLite (Pi)

    Note over S: Her 30 saniyede tetiklenir
    S->>P: GET /health
    alt Pi erişilemez
        P-->>S: timeout / hata
        S->>S: retry sayacı +1
        Note over S: 3 ardışık hata → aralık 5dk
    else Pi erişilebilir
        P-->>S: 200 OK
        S->>DB_E: Değişen kayıtları al (updated_at > last_sync)
        DB_E-->>S: [tasks, sessions, weeks] delta
        S->>P: POST /sync/push {delta}
        P->>DB_P: Upsert, çakışma: max(updated_at)
        P-->>S: 200 {conflicts:[]}
        S->>P: GET /sync/pull?since=<last_sync>
        P->>DB_P: updated_at > last_sync sorgula
        DB_P-->>P: [tasks, sessions, weeks] delta
        P-->>S: 200 {delta}
        S->>DB_E: Upsert, çakışma: max(updated_at)
        S->>DB_E: last_sync = now() kaydet
        S->>E: sync:status event (connected, timestamp)
    end
```

### Telegram Bot Akış Diyagramı

```mermaid
sequenceDiagram
    participant U as Kullanıcı
    participant TG as Telegram
    participant BOT as Bot Handler
    participant DB as SQLite (Pi)

    U->>TG: /start
    TG->>BOT: message event
    BOT->>BOT: user_id doğrula
    BOT->>DB: SELECT * FROM tasks WHERE is_active=1
    DB-->>BOT: [task listesi]
    BOT->>TG: Inline Keyboard mesajı
    TG->>U: 🎯 Görev seç:  [Kod] [Okuma] [Egzersiz]
    U->>TG: callback_query: task_id=abc
    TG->>BOT: callback_query event
    BOT->>DB: Aktif oturum var mı?
    alt Aktif oturum var
        BOT->>TG: "⚠️ Aktif oturum var: X görevi"
    else Aktif oturum yok
        BOT->>DB: INSERT sessions (start_time, task_id)
        BOT->>TG: "✅ Oturum başladı: X görevi, 14:32"
    end
```

---

## Bileşenler ve Arayüzler

### 1. personalos-server (Yeni Repo)

#### 1.1 Klasör Yapısı

```
personalos-server/
├── src/
│   ├── index.js              # Giriş noktası, Express + Bot başlatma
│   ├── db/
│   │   ├── database.js       # SQLite bağlantısı, init şeması
│   │   └── migrations/
│   │       └── 001_initial.sql
│   ├── routes/
│   │   ├── tasks.js          # /tasks endpoint'leri
│   │   ├── sessions.js       # /sessions endpoint'leri
│   │   ├── weeks.js          # /weeks endpoint'leri
│   │   ├── sync.js           # /sync/push, /sync/pull endpoint'leri
│   │   └── health.js         # /health endpoint
│   ├── middleware/
│   │   └── auth.js           # Bearer token doğrulama
│   ├── bot/
│   │   ├── botHandler.js     # Bot instance, komut yönlendirme
│   │   ├── commands/
│   │   │   ├── start.js      # /start + inline keyboard
│   │   │   ├── stop.js       # /stop
│   │   │   ├── status.js     # /status
│   │   │   ├── tasks.js      # /tasks
│   │   │   └── help.js       # /help
│   │   └── callbackHandler.js # Inline keyboard callback'leri
│   └── utils/
│       ├── logger.js         # Zaman damgalı log
│       └── timeHelpers.js    # Tarih/süre yardımcı fonksiyonlar
├── install.sh                # Tek komutlu kurulum betiği
├── personalos-server.service # systemd unit dosyası
├── .env.example              # Örnek ortam değişkenleri
├── package.json
└── README.md
```

#### 1.2 REST API Endpoint'leri

| Method | Path | Açıklama | Auth |
|--------|------|----------|------|
| GET | `/health` | Sunucu + DB sağlık durumu | ✗ |
| GET | `/tasks` | Tüm aktif görevleri listele | ✓ |
| POST | `/tasks` | Yeni görev oluştur | ✓ |
| PUT | `/tasks/:id` | Görev güncelle | ✓ |
| DELETE | `/tasks/:id` | Görevi pasifleştir (soft delete) | ✓ |
| GET | `/weeks/current` | Mevcut haftayı al/oluştur | ✓ |
| GET | `/weeks` | Tüm haftaları listele | ✓ |
| POST | `/weeks/:id/close` | Haftayı kapat | ✓ |
| GET | `/sessions` | Oturumları listele (query: week_id) | ✓ |
| POST | `/sessions/start` | Yeni oturum başlat | ✓ |
| POST | `/sessions/stop` | Aktif oturumu durdur | ✓ |
| POST | `/sync/push` | Electron → Pi delta gönder | ✓ |
| GET | `/sync/pull` | Pi → Electron delta çek (`?since=`) | ✓ |

#### 1.3 Auth Middleware Arayüzü

```javascript
// middleware/auth.js
function requireAuth(req, res, next) {
  const header = req.headers['authorization'] ?? '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token || token !== process.env.API_SECRET) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  next();
}
```

#### 1.4 systemd Servis Dosyası

```ini
[Unit]
Description=PersonalOS Server
After=network.target

[Service]
Type=simple
User=pi
WorkingDirectory=/home/pi/personalos-server
EnvironmentFile=/home/pi/personalos-server/.env
ExecStart=/usr/bin/node src/index.js
Restart=on-failure
RestartSec=5
StandardOutput=journal
StandardError=journal

[Install]
WantedBy=multi-user.target
```

---

### 2. Electron Uygulaması Değişiklikleri

#### 2.1 Klasör Yapısı (Ek Dosyalar)

```
electron/
├── main.js              # Mevcut (değiştirilecek: JSON→SQLite, IPC eklenir)
├── preload.js           # Mevcut (sync IPC'leri eklenir)
├── database.js          # YENİ: SQLite bağlantı yönetimi
├── syncService.js       # YENİ: SyncService modülü
├── migrations/
│   └── 001_initial.sql  # YENİ: Şema + updated_at sütunları
└── package.json
```

#### 2.2 SyncService Modülü Arayüzü

```javascript
// electron/syncService.js
class SyncService {
  constructor(db, getSettings)
  start()                    // Periyodik sync başlat (30s interval)
  stop()                     // Interval temizle
  async runSync()            // Tek sync döngüsü çalıştır
  async checkHealth(baseUrl) // Pi'ye health check
  async push(baseUrl, token, since)  // Delta push
  async pull(baseUrl, token, since)  // Delta pull
  async applyDelta(delta)    // Upsert, last-write-wins
  getStatus()                // { connected, lastSync, retryCount }
}
```

#### 2.3 Yeni IPC Handler'lar (main.js'e eklenir)

| IPC Kanalı | Yön | Açıklama |
|---|---|---|
| `sync:getStatus` | renderer → main | Sync durumunu al |
| `sync:trigger` | renderer → main | Manuel sync tetikle |
| `settings:get` | renderer → main | Pi adresi, API_SECRET oku |
| `settings:set` | renderer → main | Pi adresi, API_SECRET kaydet |
| `sync:status` | main → renderer | Durum değişimi bildirimi |

#### 2.4 Preload.js Ek Arayüzü

```javascript
// preload.js'e eklenecek
sync: {
  getStatus: () => ipcRenderer.invoke('sync:getStatus'),
  trigger: () => ipcRenderer.invoke('sync:trigger'),
  onStatus: (cb) => ipcRenderer.on('sync:status', (_e, s) => cb(s)),
},
settings: {
  get: () => ipcRenderer.invoke('settings:get'),
  set: (s) => ipcRenderer.invoke('settings:set', s),
},
```

#### 2.5 UI Sync Durum Göstergesi

`WeekHeader.tsx` bileşenine sağ üst köşeye eklenir:

```
● Bağlı  (yeşil) — son sync: 14:32
● Bağlantı kesildi  (kırmızı) — yerel mod
◌ Senkronize ediliyor...  (sarı, dönen)
```

---

## Veri Modelleri

### Ortak Şema (Electron SQLite ve Pi SQLite)

Her iki veritabanı aynı tablo şemasını kullanır. JSON veri katmanından tek fark `updated_at` sütununun eklenmesidir.

```sql
-- tasks tablosu
CREATE TABLE IF NOT EXISTS tasks (
  id                       TEXT PRIMARY KEY,
  name                     TEXT NOT NULL,
  category                 TEXT NOT NULL,
  weekly_target_minutes    INTEGER NOT NULL,
  min_required_minutes     INTEGER NOT NULL,
  stretch_target_minutes   INTEGER,
  color                    TEXT NOT NULL,
  pomodoro_length_minutes  INTEGER NOT NULL DEFAULT 25,
  is_active                INTEGER NOT NULL DEFAULT 1,  -- 0/1
  created_at               TEXT NOT NULL,               -- ISO 8601
  updated_at               TEXT NOT NULL                -- ISO 8601, sync için
);

-- weeks tablosu
CREATE TABLE IF NOT EXISTS weeks (
  id                        TEXT PRIMARY KEY,
  start_date                TEXT NOT NULL,              -- ISO 8601
  end_date                  TEXT NOT NULL,              -- ISO 8601
  total_productive_minutes  INTEGER NOT NULL DEFAULT 0,
  created_at                TEXT NOT NULL,
  updated_at                TEXT NOT NULL
);

-- sessions tablosu
CREATE TABLE IF NOT EXISTS sessions (
  id               TEXT PRIMARY KEY,
  task_id          TEXT NOT NULL REFERENCES tasks(id),
  week_id          TEXT NOT NULL REFERENCES weeks(id),
  start_time       TEXT NOT NULL,    -- ISO 8601
  end_time         TEXT,             -- NULL = aktif oturum
  duration_minutes INTEGER,          -- NULL = aktif oturum
  focus_rating     INTEGER,          -- 1-5, NULL = henüz yok
  notes            TEXT,
  created_at       TEXT NOT NULL,
  updated_at       TEXT NOT NULL,
  source           TEXT NOT NULL DEFAULT 'electron'  -- 'electron' | 'telegram'
);

-- sync_state tablosu (her iki tarafta da bulunur, sadece Electron kullanır)
CREATE TABLE IF NOT EXISTS sync_state (
  key    TEXT PRIMARY KEY,
  value  TEXT NOT NULL
);
-- Örnek satır: ('last_sync_at', '2025-01-15T14:32:00.000Z')
```

### Sync Delta Payload Formatı

```typescript
// POST /sync/push  ve  GET /sync/pull yanıtı için ortak format
interface SyncDelta {
  tasks:    Task[];       // updated_at > since olan kayıtlar
  weeks:    Week[];
  sessions: Session[];
  pushedAt: string;      // ISO 8601, gönderen tarafın zaman damgası
}

interface SyncPushResponse {
  accepted: number;      // başarıyla upsert edilen kayıt sayısı
  conflicts: {           // last-write-wins ile çözülen çakışmalar
    id: string;
    table: string;
    winner: 'local' | 'remote';
  }[];
}
```

### .env Dosyası Yapısı (Pi)

```bash
# .env.example
PORT=3001
TELEGRAM_BOT_TOKEN=your_bot_token_here
TELEGRAM_ALLOWED_USER_ID=123456789
API_SECRET=change_this_to_a_random_secret
DB_PATH=/home/pi/personalos-server/data/personalos.db
LOG_PATH=/home/pi/personalos-server/logs/app.log
```

### Electron Ayarlar Şeması (userData/settings.json)

```json
{
  "piBaseUrl": "http://100.64.0.1:3001",
  "apiSecret": "...",
  "syncIntervalSeconds": 30,
  "syncEnabled": true
}
```

---

## Doğruluk Özellikleri (Correctness Properties)

*Bir özellik (property), sistemin tüm geçerli çalışmalarında doğru olması gereken bir davranış veya karakteristiktir — özünde, sistemin ne yapması gerektiğine dair biçimsel bir ifadedir. Özellikler, insanın okuyabileceği gereksinimler ile makine tarafından doğrulanabilir doğruluk garantileri arasındaki köprüdür.*

### Özellik 1: Sync Delta Round-Trip Bütünlüğü

*Her geçerli* task, week veya session kaydı için: kaydı Electron yerel DB'sine ekleyip ardından push/pull sync döngüsü gerçekleştirildiğinde, Pi veritabanında aynı `id` ile kayıt bulunmalı, tüm alanlar değişmeden korunmuş olmalı ve Electron sync pull sonrasında da kaydı geri alabilmelidir.

**Doğrular: Gereksinimler 3.2, 6.2, 6.4, 7.2, 7.4**

---

### Özellik 2: Last-Write-Wins Çakışma Çözümü

*Her* aynı `id`'ye sahip iki kayıt versiyonu (biri Electron'da, biri Pi'de farklı `updated_at` değerleriyle) için: her iki versiyonu sync işlemine gönderdiğimizde, sonuçta kalan kaydın `updated_at` değeri iki versiyonun maksimum `updated_at` değerine eşit olmalıdır.

**Doğrular: Gereksinimler 3.4**

---

### Özellik 3: Tek Aktif Oturum Değişmezi

*Her* görev listesi ve herhangi bir oturum başlatma komut dizisi için (Electron veya Telegram üzerinden): `end_time IS NULL` koşulunu taşıyan oturum sayısı her zaman 0 veya 1 olmalıdır.

**Doğrular: Gereksinimler 6.3**

---

### Özellik 4: Telegram Komut Erişim Reddi

*Her* `TELEGRAM_ALLOWED_USER_ID` dışındaki rastgele `user_id` için: bota gönderilen herhangi bir komut (/start, /stop, /status, /tasks dahil), veritabanında herhangi bir yazma veya değişikliğe yol açmamalıdır.

**Doğrular: Gereksinimler 4.1, 4.2**

---

### Özellik 5: Bearer Token Reddi

*Her* geçersiz veya eksik `Authorization` başlığı içeren API isteği için: sunucu HTTP 401 döndürmeli ve veritabanına hiçbir yazma işlemi yapılmamalıdır (hem push hem de CRUD endpoint'leri için).

**Doğrular: Gereksinimler 8.2, 8.3, 8.4**

---

### Özellik 6: Offline Yerel Süreklilik ve Geri Yükleme

*Her* görev/oturum/hafta işlemi için Pi erişilemez durumdayken: işlem yerel SQLite'ta başarıyla tamamlanmalı; Pi bağlantısı yeniden kurulduğunda sonraki sync döngüsü bu kayıtları Pi'ye aktarmalı ve artık her iki DB'de de bulunmalıdır.

**Doğrular: Gereksinimler 3.3, 9.1**

---

### Özellik 7: updated_at Monotonluğu

*Her* kayıt güncelleme işlemi için: yeni `updated_at` değeri, işlem önceki `updated_at` değerinden kesinlikle büyük olmalıdır (eşit değil; her güncelleme yeni bir zaman damgası üretir).

**Doğrular: Gereksinimler 3.6, 7.2**

---

### Özellik 8: Telegram Bot Komut-Yanıt Doğruluğu

*Her* yetkili kullanıcıdan gelen komut için: `/start` komutunda yanıt mesajı tüm aktif görevleri içermeli; `/status` mesajı aktif oturumun görev adını ve geçen süreyi içermeli; `/tasks` mesajı her görev için doğru ilerleme yüzdesini (actual_minutes / weekly_target_minutes × 100) içermeli; `/stop` aktif oturum varsa oturumu durdurmalı ve doğru süreyi bildirmelidir.

**Doğrular: Gereksinimler 5.1, 5.2, 5.3, 5.5, 5.6**

---

### Özellik 9: Şema Round-Trip Uyumu

*Her* geçerli Electron format veri nesnesi (Task, Week, Session) için: nesneyi Pi SQLite'a insert edip geri okuduğumuzda, tüm alanlar (id, tarih string'leri, sayısal değerler, null alanlar) birebir korunmuş olmalıdır.

**Doğrular: Gereksinimler 7.1, 7.2, 7.3**

---

### Özellik 10: Hata Loglama Kapsamı

*Her* Pi sunucusunda gerçekleşen hata veya Telegram bot komutu için: log dosyası zaman damgası ve hata türünü içeren bir satır içermeli; ancak log satırı API_SECRET veya TELEGRAM_BOT_TOKEN değerlerini içermemelidir.

**Doğrular: Gereksinimler 9.2, 9.3, 8.5, 4.3**

---

## Hata Yönetimi

### Electron Tarafı

| Hata Senaryosu | Davranış |
|---|---|
| Pi'ye bağlanılamıyor | Yerel modda çalışmaya devam; UI'da kırmızı gösterge |
| Sync sırasında HTTP 401 | `settings:invalid-token` event'i yayınla; kullanıcıya ayarlar bildirimi |
| Sync sırasında HTTP 5xx | Retry sayacı artır; 3 ardışık hata sonrası 5dk bekleme |
| SQLite yazma hatası | İşlem geri al (transaction rollback); IPC hata döndür |
| Eksik/geçersiz Pi URL | Sync devre dışı bırak; ayarlar uyarısı göster |

### Pi Sunucu Tarafı

| Hata Senaryosu | HTTP Kodu | Davranış |
|---|---|---|
| Eksik/geçersiz token | 401 | Kısa log; istek işlenmez |
| Geçersiz request body | 400 | Doğrulama hatası detayı ile yanıt |
| Kaynak bulunamadı | 404 | `{ error: "Not found" }` |
| SQLite hatası | 500 | Hata log'a yazılır; genel mesaj döndürülür |
| Zaten aktif oturum var | 409 | `{ error: "Active session exists", sessionId }` |

### Telegram Bot Tarafı

| Hata Senaryosu | Bot Yanıtı |
|---|---|
| Yetkisiz kullanıcı | Sessiz yoksay veya kısa ret |
| DB hatası | "Bir hata oluştu, lütfen tekrar deneyin." (log'a detay) |
| Aktif oturum çakışması | "⚠️ Zaten aktif bir oturum var: [görev adı]" |
| Aktif oturum yokken /stop | "ℹ️ Şu anda aktif bir oturum bulunmuyor." |
| TELEGRAM_BOT_TOKEN eksik | Başlatma sırasında process.exit(1) + log |

---

## Test Stratejisi

### Genel Yaklaşım

İki tamamlayıcı test katmanı kullanılır:
- **Birim testleri**: Belirli örnekler, kenar durumlar ve hata koşulları
- **Özellik tabanlı testler (PBT)**: Evrensel özellikler, geniş girdi uzayında doğrulama
- **Entegrasyon testleri**: Gerçek HTTP + SQLite ile uçtan uca akışlar
- **Smoke testleri**: Tek seferlik kurulum ve konfigürasyon doğrulama

### Birim Testleri

**Pi Sunucu (`jest` ile):**
- `auth.js`: Geçerli token → `next()` çağrılır; geçersiz/eksik token → 401 döner
- `timeHelpers.js`: Süre hesaplama, hafta başlangıç/bitiş tarihi sınır değerleri
- `start.js` komutu: 0 görev, 1 görev, N görev durumları için inline keyboard oluşturma
- `stop.js` komutu: Aktif oturum varken durdurma → duration_minutes hesabı; yokken hata mesajı
- Sync delta filtresi: `updated_at > since` sorgusu doğru kayıtları döndürüyor

**Electron (`jest` + `better-sqlite3` in-memory ile):**
- `database.js` migration: `updated_at` sütunları oluşturuldu, `sync_state` tablosu mevcut
- `SyncService.applyDelta()`: Yeni kayıt ekleme, mevcut kaydı güncelleme, null alanlar korunuyor
- Retry mantığı: 0-2 hata → 30s interval; ≥3 hata → 300s interval

### Özellik Tabanlı Testler (Property-Based Tests)

**Kütüphane:** `fast-check` (hem Pi sunucu hem Electron testleri için)

Her özellik testi minimum **100 iterasyon** çalıştırılacak şekilde yapılandırılmalıdır.

```javascript
// Özellik 1 — Sync Delta Round-Trip Bütünlüğü
// Feature: pi-telegram-sync, Property 1: Sync Delta Round-Trip Integrity
// Rastgele Task/Week/Session nesneleri üret →
// Electron DB'ye ekle → push ile Pi'ye gönder → pull ile geri al →
// Pi DB ve Electron DB'de id, tüm alanlar korunmuş olduğunu doğrula
```

```javascript
// Özellik 2 — Last-Write-Wins Çakışma Çözümü
// Feature: pi-telegram-sync, Property 2: Last-Write-Wins Conflict Resolution
// Aynı id, rastgele farklı updated_at değerleri olan iki kayıt versiyonu üret →
// applyDelta() ile her iki versiyonu gönder →
// Sonuçta kalan kaydın updated_at'ının max(v1.updated_at, v2.updated_at) olduğunu doğrula
```

```javascript
// Özellik 3 — Tek Aktif Oturum Değişmezi
// Feature: pi-telegram-sync, Property 3: Single Active Session Invariant
// Rastgele görev listesi ile ardışık oturum başlatma istekleri üret →
// Her istek sonrasında DB'de end_time IS NULL kayıt sayısının ≤1 olduğunu doğrula
```

```javascript
// Özellik 4 — Telegram Komut Erişim Reddi
// Feature: pi-telegram-sync, Property 4: Telegram Unauthorized Access Rejection
// TELEGRAM_ALLOWED_USER_ID dışında rastgele user_id üret →
// Tüm bot komutlarını bu user_id ile gönder →
// DB'de write count'un değişmediğini doğrula
```

```javascript
// Özellik 5 — Bearer Token Reddi
// Feature: pi-telegram-sync, Property 5: Bearer Token Rejection
// Rastgele string tokenlar üret (gerçek API_SECRET dışında) →
// Auth gerektiren tüm endpoint'lere gönder →
// HTTP 401 döndüğünü ve DB write count değişmediğini doğrula
```

```javascript
// Özellik 6 — Offline Yerel Süreklilik ve Geri Yükleme
// Feature: pi-telegram-sync, Property 6: Offline Continuity and Recovery
// Pi bağlantısını mock'la kapat → rastgele CRUD işlemleri üret →
// Tüm işlemlerin yerel SQLite'ta tamamlandığını doğrula →
// Pi bağlantısını aç → sync çalıştır →
// Tüm yerel kayıtların Pi DB'de de mevcut olduğunu doğrula
```

```javascript
// Özellik 7 — updated_at Monotonluğu
// Feature: pi-telegram-sync, Property 7: updated_at Monotonicity
// Rastgele başlangıç updated_at ile rastgele güncelleme dizisi üret →
// Her güncellemeden sonra yeni updated_at > önceki updated_at olduğunu doğrula
```

```javascript
// Özellik 8 — Telegram Bot Komut-Yanıt Doğruluğu
// Feature: pi-telegram-sync, Property 8: Telegram Command Response Accuracy
// Rastgele aktif görev listesi ile haftalık oturum verisi üret →
// /start yanıtının tüm görevleri; /tasks yanıtının doğru ilerleme yüzdelerini;
// /status yanıtının aktif oturumun görev adı ve geçen süresini içerdiğini doğrula
```

```javascript
// Özellik 9 — Şema Round-Trip Uyumu
// Feature: pi-telegram-sync, Property 9: Schema Round-Trip Compatibility
// Rastgele geçerli Task/Week/Session nesneleri üret (Electron formatında) →
// Pi SQLite'a insert et → SELECT ile geri oku →
// Tüm alanların (id, tarih string'leri, sayısal değerler, null'lar) değişmediğini doğrula
```

```javascript
// Özellik 10 — Hata Loglama Kapsamı ve Güvenliği
// Feature: pi-telegram-sync, Property 10: Error Logging Coverage and Safety
// Rastgele hata türleri ve bot komutları üret →
// Log dosyasının timestamp + hata türü içerdiğini doğrula →
// Log dosyasının API_SECRET ve TELEGRAM_BOT_TOKEN değerlerini içermediğini doğrula
```

### Entegrasyon Testleri

- Pi sunucu gerçek SQLite ile: `POST /sessions/start` → `POST /sessions/stop` → `GET /sync/pull` tam akışı
- Electron + Pi gerçek HTTP (test ortamı): Push/pull döngüsü, bağlantı kopma ve geri gelme
- Telegram Bot (mock Telegram API ile): `/start` → inline keyboard callback → `/stop` → `/status` akışı
- Migration entegrasyon testi: Mevcut JSON verisi → SQLite'a aktarım → veri bütünlüğü

### Smoke Testleri

- `install.sh` gerçek Pi ortamında çalıştırılır; exit code 0 ve `systemctl status personalos-server` → `Active: running`
- `GET /health` → `{ status: "ok", db: "connected" }` döner (auth gerektirmez)
- Electron uygulama başlatma → SQLite migration başarıyla tamamlanır, mevcut JSON verisi aktarılır
- Eksik `TELEGRAM_BOT_TOKEN` ile başlatma → `process.exit(1)` ve log'da açıklayıcı hata
- Eksik `API_SECRET` ile API isteği → `401 Unauthorized`
