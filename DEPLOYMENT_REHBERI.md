---
description: Vercel üzerinde canlıya alma ve veritabanı kurulum rehberi.
---

# 🚀 Vercel Deployment Rehberi (Adım Adım)

Bu rehber, uygulamanızı internette canlıya almak için yapmanız gerekenleri en basit haliyle anlatır. Hiç kod bilmenize gerek yok, sadece adımları takip edin.

## 1. Mantığı Anlayalım (Veritabanı Nedir?)
Uygulamanızın çalışması için iki şeye ihtiyacı var:
1.  **Beyin (Kodlar):** Yazdığımız program. Bunu **Vercel**'e koyacağız.
2.  **Hafıza (Veritabanı):** Kullanıcıların, testlerin ve raporların kaydedildiği yer. Vercel'de hafıza kalıcı değildir (bilgisayar kapanınca silinen RAM gibi), bu yüzden kalıcı bir hafıza kiralayacağız. Bunun için **Neon (Postgres)** kullanacağız. Ücretsiz ve çok hızlıdır.

---

## 2. Hazırlık (GitHub)
Kodlarınızı önce GitHub'a (kod deposuna) göndermemiz lazım. Eğer zaten yaptıysanız bu adımı geçin.

1.  [GitHub.com](https://github.com) adresine gidin ve üye olun.
2.  Sağ üstten **"+"** işaretine basıp **"New repository"** deyin.
3.  Bir isim verin (örn: `edu-assessment`) ve **"Create repository"** butonuna basın.
4.  VS Code terminalini açın ve şu komutları sırasıyla yazın (GitHub'ın size verdiği linki kullanın):
    ```bash
    git init
    git add .
    git commit -m "İlk yükleme"
    git branch -M main
    git remote add origin https://github.com/keremozkar/algo-ritmik.git
    git push -u origin main
    ```
    *(Bu kısımda GitHub şifrenizi sorabilir, giriş yapın)*.

---

## 3. Hafızayı Oluşturma (Neon Veritabanı)
Şimdi verilerimizin duracağı kasayı açalım.

1.  [Neon.tech](https://neon.tech) adresine gidin ve **"Sign Up"** diyerek (GitHub ile) giriş yapın.
2.  **"New Project"** butonuna basın.
3.  Proje ismi verin (örn: `edu-db`), bölge olarak `Frankfurt` (Bize yakın) seçin ve **"Create Project"** deyin.
4.  Karşınıza bir kod penceresi çıkacak. Orada **"Connection String"** yazan yerde `postgres://...` diye başlayan uzun bir yazı göreceksiniz.
5.  **Bunu kopyalayın ve güvenli bir not defterine yapıştırın.** Bu sizin kasa anahtarınız.
6.  Hemen altta **"Pool Mode"** diye bir kutucuk varsa işaretleyin (işaretli değilse de sorun değil).

---

## 4. Uygulamayı Yayına Alma (Vercel)
Şimdi beyni (uygulamayı) Vercel'e yükleyip, hafızayı (Neon) ona tanıtacağız.

1.  [Vercel.com](https://vercel.com) adresine gidin ve **"Sign Up"** diyerek (GitHub ile) giriş yapın.
2.  **"Add New..."** butonuna basıp **"Project"** seçin.
3.  Solda GitHub hesabınızı göreceksiniz. Az önce oluşturduğunuz `edu-assessment` projesinin yanındaki **"Import"** butonuna basın.
4.  **Configure Project** ekranı gelecek. Burada **"Environment Variables"** sekmesini açın.
5.  Buraya kasa anahtarımızı gireceğiz:
    *   **Key:** `DATABASE_URL`
    *   **Value:** *(Neon'dan kopyaladığınız `postgres://...` ile başlayan o uzun yazı)*
6.  **"Add"** butonuna basın.
7.  Aynı yere bir şifreleme anahtarı daha ekleyelim (Güvenlik için):
    *   **Key:** `AUTH_SECRET`
    *   **Value:** *(Rastgele uzun bir yazı sallayın, örn: `3290482309482309skjdfhsdkjf`)*
8.  **"Add"** butonuna basın.
9.  Aşağıdaki mavi **"Deploy"** butonuna basın.

---

## 5. Veritabanını Kurma (Son Adım)
Vercel uygulamayı kurdu ama veritabanı (kasamız) hala boş. İçine tabloları (rafları) yerleştirmemiz lazım.

1.  Vercel'de projenizin paneline gidin.
2.  Üst menüden **"Settings"** -> soldan **"Build & Development Settings"** kısmına gelin.
3.  **"Build Command"** yazan yeri bulun. Normalde `next build` yazar.
4.  Bunu `npx prisma generate && npx prisma db push && next build` olarak değiştirin.
    *   *Bu komut şunu der: "Önce veritabanı tablolarını oluştur, sonra siteyi hazırla."*
5.  **"Save"** deyin.
6.  Şimdi en üstten **"Deployments"** sekmesine gidin.
7.  Son yüklemenizin yanındaki üç noktaya tıklayıp **"Redeploy"** deyin.

Tebrikler! 🚀 İşlem bitince Vercel size bir link verecek (örn: `edu-assessment.vercel.app`). Bu linke tıklayarak uygulamanızı kullanabilirsiniz.

---

### Küçük Bir Not:
İlk açılışta veritabanı boş olduğu için giriş yapacak kullanıcınız olmayabilir.
*   Yerel bilgisayarınızdaki `prisma/seed.ts` dosyamızda tanımlı kullanıcıları (test@test.com vb.) oraya da eklemek isterseniz, Vercel'in terminaline ihtiyacımız olacak veya Build Command içine seed komutunu da ekleyebiliriz ama şimdilik en temizi:
    *   Uygulama açılınca `/login` sayfasına gidin.
    *   Eğer veritabanında hiç kullanıcı yoksa, manuel eklememiz gerekebilir. Veya `Build Command`'i şu şekilde güncelleyebilirsiniz:
    `npx prisma generate && npx prisma db push && npx prisma db seed && next build`
    *(Bu komut her güncellemede verileri sıfırlayabilir, o yüzden sadece ilk seferde kullanıp sonra eski haline (`npx prisma generate && next build`) getirmek daha sağlıklıdır.)*
