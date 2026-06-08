# Gereksinimler Dokümanı

## Giriş

Bu doküman, PersonalOS Electron uygulamasına Raspberry Pi + Telegram Bot entegrasyonunu eklemek için gereksinimleri tanımlar. Sistem, Pi üzerinde çalışan bir REST API sunucusu ve Telegram botu içerir. Electron uygulaması offline-first çalışmaya devam eder; Pi çevrimiçi olduğunda iki taraf arasında otomatik veri senkronizasyonu gerçekleşir. Kullanıcı, Telegram üzerinden görev başlatma, durdurma ve durum görme işlemlerini gerçekleştirebilir.

## Sözlük

- **PersonalOS**: Electron tabanlı haftalık zaman takip masaüstü uygulaması.
- **Pi_Sunucu**: Raspberry Pi üzerinde çalışan Node.js/Express + SQLite backend sunucu uygulaması.
- **Electron_Uygulaması**: Masaüstünde çalışan, yerel JSON dosyasında veri saklayan mevcut PersonalOS istemcisi.
- **Telegram_Botu**: Pi_Sunucu tarafından yönetilen, Telegram API üzerinden kullanıcıyla etkileşime giren bot.
- **Sync_Servisi**: Electron_Uygulaması içinde çalışan, Pi_Sunucu ile periyodik senkronizasyonu yöneten modül.
- **Görev**: Kullanıcının tanımladığı, haftalık hedefler içeren zaman takip birimi (`Task` tipi).
- **Oturum**: Bir görev üzerinde gerçekleştirilen zaman aralığı (`Session` tipi).
- **Hafta**: Pazartesi başlangıçlı yedi günlük dönem (`Week` tipi).
- **Tailscale**: Pi ile masaüstü arasında VPN ağı oluşturan, statik IP gerektirmeyen servis.
- **Aktif Oturum**: `end_time` alanı `null` olan, hâlâ devam eden oturum.
- **Sync Damgası**: Son başarılı senkronizasyonun ISO 8601 formatındaki zaman damgası.
- **Inline Klavye**: Telegram mesajlarına eklenmiş, tıklanabilir buton grupları içeren arayüz bileşeni.
- **Çakışma**: Aynı kayıt için Electron ve Pi veritabanlarının farklı değerler içermesi durumu.

---

## Gereksinimler

### Gereksinim 1: Pi Sunucu Kurulumu

**Kullanıcı Hikayesi:** Bir kullanıcı olarak, Raspberry Pi üzerine tek bir komutla sunucuyu kurabilmek istiyorum; böylece teknik bilgi gerektirmeden kurulumu tamamlayabileyim.

#### Kabul Kriterleri

1. THE Pi_Sunucu SHALL `install.sh` adlı bir kabuk betiği içermek ve bu betik çalıştırıldığında Node.js bağımlılıklarını, SQLite veritabanını ve systemd servis dosyasını otomatik olarak yapılandırmalıdır.
2. WHEN `install.sh` betiği `curl` komutuyla uzak sunucudan çekilip çalıştırıldığında, THE Pi_Sunucu SHALL tek kullanıcı etkileşimi gerektirmeden kurulumu tamamlamalıdır.
3. THE Pi_Sunucu SHALL bir systemd `.service` dosyasıyla tanımlanmalı ve Raspberry Pi her yeniden başladığında otomatik olarak çalışmaya başlamalıdır.
4. THE Pi_Sunucu SHALL kurulum sırasında Telegram bot token'ını ve izin verilen Telegram kullanıcı kimliğini ortam değişkenleri aracılığıyla almalıdır.
5. IF `install.sh` çalıştırıldığında Node.js mevcut değilse, THEN THE Pi_Sunucu SHALL kurulum betiğini durdurmadan önce kullanıcıya anlaşılır bir hata mesajı göstermelidir.
6. THE Pi_Sunucu SHALL ayrı bir GitHub reposunda (`personalos-server`) barındırılmalı ve mevcut PersonalOS reposunu değiştirmemelidir.

---

### Gereksinim 2: Pi Sunucu REST API

**Kullanıcı Hikayesi:** Bir geliştirici olarak, Pi üzerinde standart bir REST API'ye sahip olmak istiyorum; böylece Electron uygulaması ve Telegram botu aynı veri kaynağını kullanabilsin.

#### Kabul Kriterleri

1. THE Pi_Sunucu SHALL HTTP üzerinden `GET /tasks`, `POST /tasks`, `PUT /tasks/:id`, `DELETE /tasks/:id` uç noktalarını sunmalıdır.
2. THE Pi_Sunucu SHALL HTTP üzerinden `GET /weeks/current`, `GET /weeks`, `POST /weeks/:id/close` uç noktalarını sunmalıdır.
3. THE Pi_Sunucu SHALL HTTP üzerinden `GET /sessions`, `POST /sessions/start`, `POST /sessions/stop` uç noktalarını sunmalıdır.
4. THE Pi_Sunucu SHALL tüm API yanıtlarını JSON formatında döndürmelidir.
5. THE Pi_Sunucu SHALL `GET /health` uç noktası aracılığıyla sunucunun çalışır durumda olduğunu ve SQLite bağlantısının sağlıklı olduğunu bildirmelidir.
6. THE Pi_Sunucu SHALL API isteklerinde geçersiz veri gönderildiğinde HTTP 400 durum kodu ve açıklayıcı hata mesajı döndürmelidir.
7. THE Pi_Sunucu SHALL SQLite veritabanını, Electron_Uygulaması ile aynı veri şemasını (`tasks`, `weeks`, `sessions` tabloları) kullanarak yönetmelidir.
8. WHEN Pi_Sunucu yeniden başlatıldığında, THE Pi_Sunucu SHALL SQLite veritabanındaki mevcut verileri kaybetmemelidir.

---

### Gereksinim 3: Electron - Pi Senkronizasyonu

**Kullanıcı Hikayesi:** Bir kullanıcı olarak, masaüstünde çalışırken yaptığım değişikliklerin Pi ile, Pi'de yapılan değişikliklerin de masaüstü ile otomatik olarak eşitlenmesini istiyorum; böylece her iki cihazda da güncel veri görebileyim.

#### Kabul Kriterleri

1. THE Sync_Servisi SHALL Electron_Uygulaması çalışırken Pi_Sunucu adresine düzenli aralıklarla (varsayılan: 30 saniye) bağlantı denemesi yapmalıdır.
2. WHEN Pi_Sunucu erişilebilir hâle geldiğinde, THE Sync_Servisi SHALL son Sync_Damgasından sonra değişen tüm görev, oturum ve hafta kayıtlarını Pi_Sunucu ile eşitlemelidir.
3. WHILE Pi_Sunucu erişilemez durumdayken, THE Electron_Uygulaması SHALL yerel JSON veritabanıyla kesintisiz çalışmaya devam etmelidir.
4. WHEN senkronizasyon sırasında aynı kayıt için Çakışma tespit edildiğinde, THE Sync_Servisi SHALL en son değiştirilen (`updated_at`) kaydı geçerli kayıt olarak kabul etmelidir.
5. THE Electron_Uygulaması SHALL senkronizasyon durumunu (bağlı/bağlantı kesildi/son sync zamanı) kullanıcı arayüzünde görünür bir göstergeyle sunmalıdır.
6. WHEN Sync_Servisi senkronizasyonu başarıyla tamamladığında, THE Sync_Servisi SHALL Sync_Damgasını güncellemelidir.
7. THE Sync_Servisi SHALL Pi_Sunucu adresini (Tailscale IP veya hostname) Electron_Uygulaması ayarlarından yapılandırılabilir olarak almalıdır.
8. IF senkronizasyon 3 ardışık deneme sonrasında başarısız olursa, THEN THE Sync_Servisi SHALL yeniden deneme aralığını 5 dakikaya çıkarmalı ve kullanıcıya bağlantı hatası bildirimi göstermelidir.

---

### Gereksinim 4: Telegram Bot - Kimlik Doğrulama ve Erişim Kontrolü

**Kullanıcı Hikayesi:** Bir kullanıcı olarak, Telegram botumun yalnızca benim komutlarıma yanıt vermesini istiyorum; böylece başka kişiler verilerimi göremez veya değiştiremez.

#### Kabul Kriterleri

1. THE Telegram_Botu SHALL yalnızca `TELEGRAM_ALLOWED_USER_ID` ortam değişkeninde tanımlı Telegram kullanıcı kimliğinden gelen mesajlara yanıt vermelidir.
2. WHEN izin verilmeyen bir kullanıcıdan mesaj geldiğinde, THE Telegram_Botu SHALL mesajı sessizce yok saymalı veya kısa bir ret mesajı göndermelidir.
3. THE Telegram_Botu SHALL bot token'ını yalnızca ortam değişkeni (`TELEGRAM_BOT_TOKEN`) aracılığıyla almalı ve bu değeri hiçbir log dosyasına yazmamalıdır.
4. IF `TELEGRAM_BOT_TOKEN` ortam değişkeni tanımlı değilse, THEN THE Pi_Sunucu SHALL başlatma sırasında hata fırlatarak durmalı ve log dosyasına açıklayıcı mesaj yazmalıdır.

---

### Gereksinim 5: Telegram Bot - Komut Arayüzü

**Kullanıcı Hikayesi:** Bir kullanıcı olarak, Telegram üzerinden kolayca görev başlatıp durdurabilmek ve mevcut durumu görebilmek istiyorum; böylece masaüstü uygulamasını açmadan zaman takibimi yönetebiliyeyim.

#### Kabul Kriterleri

1. WHEN kullanıcı `/start` komutunu gönderdiğinde, THE Telegram_Botu SHALL mevcut aktif görevleri Inline Klavye butonları olarak listelemelidir.
2. WHEN kullanıcı Inline Klavye üzerinden bir görev seçtiğinde, THE Telegram_Botu SHALL Pi_Sunucu üzerinde o görev için yeni bir Aktif Oturum başlatmalı ve başlangıç zamanını kullanıcıya bildirmelidir.
3. WHEN kullanıcı `/stop` komutunu gönderdiğinde ve bir Aktif Oturum varsa, THE Telegram_Botu SHALL oturumu durdurmalı, süreyi dakika cinsinden hesaplamalı ve kullanıcıya sonuç mesajı göndermelidir.
4. WHEN kullanıcı `/stop` komutunu gönderdiğinde ve Aktif Oturum yoksa, THE Telegram_Botu SHALL kullanıcıya aktif oturum bulunmadığını bildirmelidir.
5. WHEN kullanıcı `/status` komutunu gönderdiğinde, THE Telegram_Botu SHALL mevcut Aktif Oturumu (görev adı, geçen süre) veya aktif oturum yoksa bu durumu kullanıcıya bildirmelidir.
6. WHEN kullanıcı `/tasks` komutunu gönderdiğinde, THE Telegram_Botu SHALL o haftaki tüm aktif görevleri ve her birinin haftalık ilerleme yüzdesini (gerçekleşen/hedef dakika) listeleyen bir mesaj göndermelidir.
7. THE Telegram_Botu SHALL `/help` komutuna yanıt olarak tüm desteklenen komutları ve kısa açıklamalarını içeren bir mesaj göndermelidir.
8. IF Pi_Sunucu veritabanına erişimde hata oluşursa, THEN THE Telegram_Botu SHALL kullanıcıya teknik detay vermeden genel bir hata mesajı göndermeli ve hatayı log dosyasına kaydetmelidir.

---

### Gereksinim 6: Telegram Bot - Oturum Yönetimi

**Kullanıcı Hikayesi:** Bir kullanıcı olarak, Telegram'dan başlattığım oturumun Electron uygulamasında da görünmesini istiyorum; böylece tüm verilerimin tutarlı olduğundan emin olabileyim.

#### Kabul Kriterleri

1. WHEN Telegram_Botu üzerinden bir oturum başlatıldığında, THE Pi_Sunucu SHALL bu oturumu SQLite veritabanına kaydetmelidir.
2. WHEN Electron_Uygulaması bir sonraki senkronizasyon döngüsünde Pi_Sunucu ile bağlantı kurduğunda, THE Sync_Servisi SHALL Telegram_Botu aracılığıyla başlatılmış oturumları yerel veritabanına aktarmalıdır.
3. THE Pi_Sunucu SHALL herhangi bir anda yalnızca bir Aktif Oturumun var olmasına izin vermeli; yeni oturum başlatma isteği geldiğinde önceki Aktif Oturum varsa kullanıcıyı uyarmalıdır.
4. WHEN Electron_Uygulaması bir oturumu yerel olarak başlatır ve Pi_Sunucu erişilebilir durumdaysa, THE Sync_Servisi SHALL oturumu Pi_Sunucu'ya senkronize etmelidir.

---

### Gereksinim 7: Veri Tutarlılığı ve Şema Yönetimi

**Kullanıcı Hikayesi:** Bir geliştirici olarak, her iki veritabanının da aynı veri yapısını kullanmasını istiyorum; böylece senkronizasyon sırasında veri kaybı veya bozulması yaşanmasın.

#### Kabul Kriterleri

1. THE Pi_Sunucu SHALL Electron_Uygulaması ile aynı alanları içeren `tasks`, `weeks`, `sessions` tablolarını SQLite'ta oluşturmalıdır.
2. THE Sync_Servisi SHALL senkronizasyon sırasında veri türü dönüşümlerini (ISO 8601 tarih dizileri, dakika cinsinden sayısal değerler) doğrulamalıdır.
3. THE Pi_Sunucu SHALL veritabanı şeması değiştiğinde mevcut verileri koruyarak geçiş (migration) yapabilmelidir.
4. THE Sync_Servisi SHALL senkronizasyon sırasında her kaydın `id` alanını birincil anahtar olarak kullanarak iki veritabanı arasında eşleştirme yapmalıdır.
5. IF senkronizasyon sırasında bir kayıt Pi_Sunucu'da mevcutsa ancak Electron_Uygulaması'nda yoksa, THEN THE Sync_Servisi SHALL bu kaydı Electron_Uygulaması'na eklemeli ve Çakışma saymadan işlemi tamamlamalıdır.

---

### Gereksinim 8: Güvenlik ve Ağ

**Kullanıcı Hikayesi:** Bir kullanıcı olarak, Pi sunucumun yalnızca benim cihazlarımdan erişilebilir olmasını istiyorum; böylece verilerimin güvende olduğundan emin olayım.

#### Kabul Kriterleri

1. THE Pi_Sunucu SHALL varsayılan olarak Tailscale ağ arayüzüne bağlanmalı ve yerel ağ dışından doğrudan internet erişimine kapalı olmalıdır.
2. THE Pi_Sunucu SHALL her API isteğini, önceden yapılandırılmış bir paylaşılan `API_SECRET` token ile doğrulamalıdır.
3. THE Sync_Servisi SHALL Pi_Sunucu'ya her istekte `Authorization: Bearer <API_SECRET>` başlığını eklemelidir.
4. IF API isteği geçersiz veya eksik token içeriyorsa, THEN THE Pi_Sunucu SHALL HTTP 401 durum kodu döndürmeli ve isteği işlememelidir.
5. THE Pi_Sunucu SHALL `API_SECRET` değerini yalnızca ortam değişkeni aracılığıyla almalı ve bu değeri hiçbir log dosyasına yazmamalıdır.

---

### Gereksinim 9: Hata Toleransı ve Loglama

**Kullanıcı Hikayesi:** Bir kullanıcı olarak, Pi çevrimdışıyken ya da hata durumlarında Electron uygulamasının ve Telegram botunun yönetilebilir biçimde davranmasını istiyorum; böylece veri kaybı yaşamadan çalışmaya devam edebileyim.

#### Kabul Kriterleri

1. WHILE Pi_Sunucu erişilemez durumdayken, THE Electron_Uygulaması SHALL tüm temel işlevlerini (görev başlatma, durdurma, görüntüleme) kesintisiz sürdürmelidir.
2. THE Pi_Sunucu SHALL tüm hataları, zaman damgası ve hata türüyle birlikte bir log dosyasına kaydetmelidir.
3. THE Telegram_Botu SHALL kullanıcıdan Telegram arayüzü aracılığıyla gelen her komutu ve botun yanıtını log dosyasına kaydetmelidir.
4. IF Pi_Sunucu başlatma sırasında SQLite veritabanı oluşturulamazsa, THEN THE Pi_Sunucu SHALL işlemi durdurmadan önce log dosyasına açıklayıcı hata yazmalıdır.
5. THE Pi_Sunucu SHALL `systemd journal` ile uyumlu log formatı kullanmalı; böylece `journalctl -u personalos-server` komutuyla loglar izlenebilmelidir.
