<div align="center">

# dsh-persian

**پشتیبانی کامل فارسی برای DeepSeek Harness — یک پلاگین، به‌جای سه تا.**

جهت راست‌به‌چپ بلوک‌به‌بلوک · انتخاب فونت فارسی · کامنت فارسی در کد

[نصب](#نصب) · [تنظیمات](#تنظیمات) · [English](#english)

</div>

---

## چه می‌کند

سه کاری که قبلاً سه پلاگین جدا (یا یک پلاگین دست‌ساز و ناقص) می‌خواست، حالا در یک بسته:

### ۱) راست‌به‌چپِ درست، بلوک‌به‌بلوک

CSS فقط یک مکانیزم خودکار برای جهت دارد — `unicode-bidi: plaintext` — و آن هم جهت هر پاراگراف را از **اولین حرف قوی** تعیین می‌کند. یعنی پاراگرافی که با یک اسم لاتین شروع می‌شود (مثل `DeepSeek Harness یک ابزار کدنویسی است`) چپ‌به‌راست می‌ماند، تورفتگی لیست سمت اشتباه می‌افتد و خط نقل‌قول سمت چپ می‌چسبد.

این پلاگین تصمیم را از **خودِ کلمات بلوک** می‌گیرد، نسبت حروف فارسی را می‌سنجد و نتیجه را به‌صورت یک `dir` واقعی می‌نویسد. نتیجه:

| متن | جهت |
|---|---|
| `DeepSeek Harness یک ابزار کدنویسی است` | RTL |
| `Error: اتصال به سرور قطع شد` | RTL |
| `npm install و بعد دوباره اجرا کن` | RTL |
| `The build failed while parsing سلام in the file` | LTR |
| `git status` داخل متن فارسی | همان جهت جمله، بدون به‌هم‌ریختن کد |

کد، فرمول، مسیر فایل، هش و `@scope/name` در شمارش رأی نمی‌دهند تا یک اسم فنی کل جمله را برنگرداند. تصمیم هنگام استریم شدن پاسخ هم پایدار می‌ماند (هیسترزیس) و لیست‌ها استایل `persian` می‌گیرند.

### ۲) فونت فارسی، جدا از فونت لاتین

یک ردیف در **Settings → General** اضافه می‌شود که فونت‌های فارسیِ **نصب‌شده روی همین دستگاه** را نشان می‌دهد (با اندازه‌گیری واقعی گلیف، نه فرض کردن اسم). فونت انتخابی فقط روی حروف فارسی/عربی اثر می‌گذارد؛ متن لاتین فونت خود اپ را نگه می‌دارد و اندازهٔ متن هم دست‌نخورده می‌ماند. انتخاب در پروفایل ذخیره می‌شود و قبل از اولین رنگ‌آمیزی صفحه اعمال می‌شود.

### ۳) کامنت فارسی در کد

در خط کدی که هم قبل و هم بعد از علامت کامنت فارسی دارد، الگوریتم دوسویه یونیکد تکه‌های فارسی را به هم می‌چسباند و ترتیب را برعکس می‌کند. این پلاگین فقط دنبالهٔ کامنت را جدا (isolate) می‌کند تا کدِ جلوی آن همان‌طور بماند که نوشته شده.

---

## نصب

```sh
# مستقیم از گیت‌هاب
dsh plugin --profile desktop add github:m38d1/dsh-persian
```

بعد از نصب، پنجرهٔ DeepSeek Harness را ببند و دوباره باز کن (نیمهٔ هاست باید یک‌بار بالا بیاید). اگر نسخهٔ `dsh web` استفاده می‌کنی، همان دستور را با نام پروفایل خودت بزن و سرویس را ری‌استارت کن.

> **پیش‌نیاز:** DeepSeek Harness `0.2.x`. اگر پلاگین‌های RTL دیگری مثل `dsh-fa-bidi` یا `dsh-persian-font` نصب داری، اول حذفشان کن؛ این بسته همان کار را می‌کند و نصب هم‌زمان باعث رقابت روی `dir` و فونت می‌شود.

### حذف

```sh
dsh plugin --profile desktop remove dsh-persian
```

---

## تنظیمات

| مسیر | کار |
|---|---|
| **Settings → General → Persian font** | انتخاب فونت فارسی. «Automatic» بهترین فونت نصب‌شده را انتخاب می‌کند؛ «Custom…» هر نام خانواده‌ای را می‌پذیرد. |
| مقدار ذخیره‌شده | فیلد `family` در همان ردیفِ پلاگین داخل `cordis.patch.yml` پروفایل. |

نمونه:

```yaml
- insert:
    - id: dsh-persian
      name: dsh-persian
      config:
        family: "Vazirmatn, Sahel"
```

---

## سازگاری

- DSH `0.2.x` (وب و دسکتاپ)
- کرومیوم/الکترون نسخه‌های اخیر
- بدون وابستگی npm در زمان اجرا

## ساختار

```
cordis.patch.yml   یک ردیف insert برای Loader
lib/index.js       نیمهٔ هاست: اسکیمای تنظیمات + تزریق فونت قبل از رندر
lib/client.js      نیمهٔ مرورگر: موتور جهت + ردیف تنظیمات + استایل‌ها
```

## اعتبار و مجوز

MIT. موتور جهت‌یابی و خط لولهٔ فونت از دو پلاگین MIT زیر اقتباس شده‌اند:

- [`dsh-fa-bidi`](https://www.npmjs.com/package/dsh-fa-bidi) — Ali L Firozjaei
- [`dsh-persian-font`](https://www.npmjs.com/package/dsh-persian-font) — Ali L Firozjaei

شرح کامل در [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md).

---

## English

**One plugin for Persian in DeepSeek Harness.** It merges per-block bidi for chat and Markdown (smart, word-based direction rather than first-strong-character), a Persian font picker that lists the fonts actually installed on the machine, and isolation of Persian comment tails inside code lines.

Install:

```sh
dsh plugin --profile desktop add github:m38d1/dsh-persian
```

Then close and reopen the DeepSeek Harness window. Remove any other RTL/font plugin first (`dsh-fa-bidi`, `dsh-persian-font`, `dsh-rtl-persian`) to avoid two writers on the same `dir`/font.

License: MIT. Direction and font logic are derived from `dsh-fa-bidi` and `dsh-persian-font` by Ali L Firozjaei — see [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md).
