# Lab 06 · FET Studio

**ผู้จัดทำ** นายองอาจ ผาสุข B6829292

**ENG29 2121 · Computer Programming for Electrical Engineers · 2/2569**

ทดลอง DC Bias ของ JFET, d-MOSFET และ e-MOSFET ครบ EE01–EE09 เลื่อนปรับพารามิเตอร์แล้วดูจุด Q บนกราฟ Transfer และ Drain Load Line พร้อมแรงดันที่ขา G, D, S และวิธีคำนวณภาษาไทย

[โครงการบน GitHub](https://github.com/B6829292/FET-Studio-Lab06) · [ดาวน์โหลด ZIP](https://github.com/B6829292/FET-Studio-Lab06/archive/refs/heads/main.zip) · [คลิปสาธิต](docs/lab06/demo.webm)

<a id="start-lab06"></a>

## วิธีเปิด Lab 06

แตกไฟล์ ZIP ทั้งหมด แล้วเปิดโฟลเดอร์ที่มี `app.py`, `lab06.cmd` และโฟลเดอร์ `lab06` อยู่ด้วยกัน เลือกวิธีที่สะดวกได้เลย ทั้งสามวิธีใช้วงจรและสมการชุดเดียวกัน

| ต้องการใช้งานแบบไหน | ไฟล์ที่ดับเบิลคลิกบน Windows | สิ่งที่ต้องมี |
|---|---|---|
| เปิดดูทันทีแบบออฟไลน์ | [lab06/index.html](lab06/index.html) | Chrome หรือ Edge |
| รันผ่าน Python บนเครื่อง | [lab06.cmd](lab06.cmd) | Python 3.11 ขึ้นไป |
| แชร์ให้มือถือหรือเครื่องอื่น | [lab06-ngrok.cmd](lab06-ngrok.cmd) | Python, ngrok ที่ตั้งค่าบัญชีแล้ว และอินเทอร์เน็ต |

### 1. เปิดออฟไลน์

เข้าโฟลเดอร์ `lab06` แล้วดับเบิลคลิก `index.html` เก็บไฟล์อื่นในโฟลเดอร์ไว้ด้วยกันเพื่อให้กราฟ รูปภาพ และเสียงทำงานครบ วิธีนี้เปิดได้โดยไม่ต้องติดตั้ง Python

### 2. เปิดผ่าน Python ที่ localhost:5000

บน Windows ดับเบิลคลิก `lab06.cmd` เพื่อเปิดเบราว์เซอร์อัตโนมัติ หรือเปิด Terminal ในโฟลเดอร์ที่มี [app.py](app.py) แล้วรัน

```powershell
python app.py
```

เปิด [http://localhost:5000/](http://localhost:5000/) ในเบราว์เซอร์และเปิดหน้าต่าง Terminal ค้างไว้ระหว่างใช้งาน หากต้องการให้คำสั่งเปิดเบราว์เซอร์ให้ด้วย ให้ใช้ `python app.py --open` แทน ตัวเปิด Lab 06 ใช้ไลบรารีมาตรฐานของ Python จึงข้ามขั้นตอนติดตั้งแพ็กเกจของ Lab 05 ได้

### 3. แชร์ผ่าน ngrok

1. หากเปิดเซิร์ฟเวอร์ในข้อ 2 อยู่ ให้กด **Ctrl+C** ในหน้าต่างนั้นก่อน เพราะตัวเปิด ngrok จะเริ่มเซิร์ฟเวอร์ให้เอง
2. ดับเบิลคลิก `lab06-ngrok.cmd` หรือรันคำสั่งนี้จากโฟลเดอร์ที่มี `app.py`

   ```powershell
   python app.py --ngrok
   ```

3. คัดลอกลิงก์ **HTTPS** ข้างคำว่า **Forwarding** ในหน้าต่าง ngrok ไปเปิดบนมือถือ ลิงก์นี้เป็นสาธารณะและแสดงชื่อกับรหัสนักศึกษาที่ท้ายเว็บ

**หยุดใช้งาน** กด **Ctrl+C** ในหน้าต่างที่รันโปรแกรมเพื่อปิดเซิร์ฟเวอร์และหยุดแชร์ หากปิดเฉพาะแท็บเบราว์เซอร์ เซิร์ฟเวอร์จะยังทำงานอยู่

**ตรวจว่าเปิดถูกหน้า** เมื่อเปิดครั้งแรกจะเห็น **FET Studio · Lab 06** ที่วงจร **EE02 · JFET Self-Bias** พร้อมสถานะ **Saturation** และค่า IDQ = 2 mA, VGSQ = −2 V, VDSQ = 9 V

**ถ้าพอร์ต 5000 ไม่ว่าง** ใช้ `python app.py --port 5001 --open` เพื่อเปิด [localhost:5001](http://localhost:5001/) หรือดู [วิธีแก้ปัญหาการเปิดเว็บ](docs/lab06/README.md#run-lab06)

## ตัวอย่างและหลักฐานการทดลอง

Lab 06 พัฒนาต่อจาก [JFET Analyzer ของ Lab 05](https://github.com/B6829292/JFET-Analyzer-Lab05/tree/aeb56cc96c750786157f9caf75067bbd879e000f) โดยใช้วงจร Self-Bias เดิมเป็นกรณี EE02 และ [ตรวจผลเทียบกับโมดูล Python](tests/lab06_compare.py)

[ภาพครบ 9 วงจรและคำอธิบายสมการ](docs/lab06/README.md) · [จอมือถือ](docs/lab06/mobile.png) · [โปรแกรม Python ของ Lab 05](#lab05)

![FET Studio เลือก JFET Self-Bias และแสดงจุด Q บนสองกราฟ](docs/lab06/EE02.png)

เริ่มที่ EE02 แล้วลองเพิ่ม RS เป็น 2 kΩ เพื่อดู [การเปลี่ยนแปลงของจุด Q](docs/lab06/sensitivity.png) กด Reset แล้วลด VDD เป็น 6 V เพื่อดูว่า [เหตุใดจุดตัดจึงยังยืนยันไม่ได้](docs/lab06/warning.png) กด **ดูวิธีคำนวณ** เพื่อตรวจรากและเกณฑ์ saturation หรือ **Export PDF** เพื่อพิมพ์ผล

ลองพิมพ์ VDD = [7.999999 V](docs/lab06/boundary.png) แล้วเปลี่ยนเป็น [8 V](docs/lab06/boundary-pass.png) เพื่อดูว่าเมื่อไรจุด Q ผ่านเกณฑ์ หรือเทียบ [d-MOSFET](docs/lab06/EE04-zero.png) กับ [e-MOSFET](docs/lab06/EE07-zero.png) ที่ VG = 0 V ทั้งคู่

เลือก [หน่วยข้างช่องกรอกและผลลัพธ์](docs/lab06/units.png) ได้โดยค่าจริงคงเดิม ปุ่มโน้ตเปิดเพลงคริสต์มาส กดลูกศรข้างโน้ตเพื่อปรับเสียง เว็บเริ่มแบบเงียบทุกครั้ง

---

<a id="lab05"></a>

# Lab 05 · JFET Analyzer

**ENG29 2121 · Computer Programming for Electrical Engineers · 2/2569**

เครื่องมือ Python สำหรับตรวจคำตอบที่คำนวณมือด้วยกราฟ Transfer ของ N-channel JFET และตรวจว่าใช้สมการ Shockley กับวงจร DC Self-Bias ได้หรือไม่ ค่าเริ่มต้นใช้ IDSS = 8 mA, VP = −4 V, VDD = 15 V, RD = 2 kΩ และ RS = 1 kΩ

![หน้าจอกรอกค่าและกราฟสดของ JFET Analyzer](docs/screenshots/terminal-bias.png)

[ติดตั้งและรัน](#setup) · [ขอบเขต](docs/ideas.md#project-scope) · [แผนภาพและการตรวจแบบ](docs/design.md#architecture) · [ผลทดลอง](docs/validation.md#step-7) · [ซ้อมตอบ 5 ข้อ](docs/practice.md) · [เอกสารโครงการ](#project-docs)

## ทดลองใน Terminal

บน Windows เมื่อติดตั้งตามขั้นตอนด้านล่างแล้ว ให้ดับเบิลคลิก **`lab05.cmd`** หรือรัน `python -m jfet ui` ในสภาพแวดล้อมที่ติดตั้งแพ็กเกจแล้ว แนะนำ Windows Terminal ขนาด 100 คอลัมน์ × 28 แถวขึ้นไป

คลิกตัวเลขแล้วพิมพ์ค่าใหม่ได้เลย กด **Enter** เพื่อรับค่าที่เห็นและเลื่อนไปช่องถัดไป หรือใช้ **Tab** เลือกช่องและปุ่ม กราฟกับผลคำนวณเปลี่ยนทันที ถ้าป้อนค่าผิด โปรแกรมจะล้างผลเดิม ไฮไลต์ช่องที่ต้องแก้ และระงับการบันทึก

| ปุ่ม | วิธีทดลอง |
|---|---|
| **F1 · Transfer** | ที่ VGS = −2 V ลองเลือก IDSS จาก 8 เป็น 12 mA กระแสจะเปลี่ยนจาก 2 เป็น 3 mA ช่อง From ที่เว้นว่างจะใช้ VP ปัจจุบัน |
| **F2 · Self-bias** | กด F4 แล้วลองปุ่ม VDD ค่า 15 V, 8 V และ 6 V เพื่อดูจุด Q กรณีผ่านพอดี และคำเตือนตามลำดับ |
| **F3 · Validation** | รันชุดทดสอบอ้างอิง 25 ข้อของสมการ กราฟ และคำสั่ง CLI แยกจากค่าที่กำลังกรอกอยู่ |
| **F4 · Reset** | คืนค่าเริ่มต้นของโหมดที่เปิดอยู่ โดย IDSS กับ VP ใช้ร่วมกันทั้งสองโหมด |
| **F5 · Run & open plot** | บันทึกกราฟเต็มใน `outputs/run.png` แล้วเปิดโปรแกรมดูภาพ กด Enter ในช่องสุดท้ายก็ได้ |
| **F6 · Steps** | ดูสมการและเหตุผลที่เลือกหรือตัดรากจากค่าปัจจุบัน กด F6 หรือ Esc อีกครั้งเพื่อกลับไปแก้ค่า |
| **Esc · Exit** | ออกจากโปรแกรมเมื่ออยู่หน้าหลัก |

ดู [โหมด Transfer](docs/screenshots/terminal-transfer.png) และ [หน้าจอเตือนที่ 6 V](docs/screenshots/terminal-warning.png) ถ้าต้องการบันทึกภาพโดยไม่เปิดโปรแกรมดูภาพ ให้ใช้ `python -m jfet ui --no-open`

### ตรวจคำตอบด้วย F6

กด **F2 → F4 → F6** เพื่อดูตัวอย่าง Self-Bias ในใบงาน เมื่อ RS = 1 kΩ กระแส 2 mA ให้ VGS = −2 V อยู่ในช่วง −4 ถึง 0 V ส่วนราก 8 mA ให้ VGS = −8 V ซึ่งต่ำกว่าช่วงที่ยอมรับ จึงตัดรากนี้ออก จากนั้นตรวจว่า VDS = 9 V สูงกว่าเกณฑ์ 2 V ก่อนรับจุด Q

![ขั้นตอนคัดเลือกราก 2 mA กับ 8 mA และตรวจ saturation](docs/screenshots/terminal-steps.png)

กด **Esc** แล้วเปลี่ยน VDD เป็น 6 V และกด F6 อีกครั้ง โปรแกรมจะเตือนว่าแรงดันไม่พอและงดแสดงค่า Q สำหรับโหมด Transfer กด **F1 → F4 → F6** เพื่อตรวจการแทนค่าในสมการ Shockley หรือเปลี่ยน VGS เป็น −4 V เพื่อตรวจ cutoff

### กราฟที่บันทึกด้วย F5

![วงจร Self-Bias และจุด Q ของ JFET ที่แหล่งจ่าย 15 V](outputs/self_bias.png)

เส้นสีเขียวแสดงกระแสจากสมการ Shockley เส้นประสีส้มแสดงเงื่อนไข VGS = −ID·RS โปรแกรมตรวจแรงดันคร่อมทรานซิสเตอร์ก่อนทำเครื่องหมาย **Q** ที่จุดตัด

<a id="setup"></a>

## เริ่มใช้งาน

ใช้ Python 3.11 ขึ้นไปสำหรับชุดกราฟนี้ ทดสอบด้วย Python 3.12.10, Matplotlib 3.11.2 และ Textual 8.2.8 หากมี Git ให้เปิด Terminal แล้วดาวน์โหลดโครงการด้วยคำสั่งนี้

```bash
git clone https://github.com/B6829292/FET-Studio-Lab06.git
cd FET-Studio-Lab06
```

ถ้าดาวน์โหลด ZIP ให้แตกไฟล์แล้วเปิด Terminal ในโฟลเดอร์ที่มี `requirements.txt` และ `lab05.cmd`

### ตรวจตัวเลขทันที

สองคำสั่งนี้ใช้เฉพาะ Python มาตรฐาน

```powershell
python -m jfet transfer --vgs -2 --no-plot --steps
python -m jfet bias --vdd 15 --no-plot --steps
```

ตัวเลือก `--steps` แสดงวิธีคำนวณเหมือนปุ่ม F6 ตัดออกได้หากต้องการเฉพาะผลสรุป คำสั่งแรกต้องได้ ID = 2 mA คำสั่งที่สองต้องได้ IDQ = 2 mA, VGSQ = −2 V, VDSQ = 9 V และสถานะ `SATURATION`

### ตั้งค่ากราฟและรันชุดทดสอบ

**Windows PowerShell** สำหรับเครื่องใหม่

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\lab05.cmd transfer --vgs -2 --out outputs/run-transfer.png
.\lab05.cmd bias --vdd 15 --out outputs/run-bias.png
.\.venv\Scripts\python.exe -m unittest discover -v
```

ตัวเรียก `lab05.cmd` จะเลือกใช้ `.venv` ในโครงการก่อน ตามด้วยสภาพแวดล้อม `%LOCALAPPDATA%\venvs\jfet-lab05` ถ้ามี แล้วจึงใช้ Python ใน PATH ดับเบิลคลิกเพื่อเปิดหน้ากรอกค่า หรือใช้คำสั่งเดิมเพื่อคำนวณครั้งเดียวได้ตามตัวอย่าง

**macOS / Linux**

```bash
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
python -m jfet ui
python -m jfet bias
python -m unittest discover -v
```

## ทดลองเปลี่ยนพารามิเตอร์

ใช้ `python -m jfet` ในสภาพแวดล้อมที่ติดตั้งแล้ว บน Windows ใช้ `.\lab05.cmd` แทนได้ทุกตัวอย่างด้านล่าง

### 1. ตรวจค่ากระแสและกราฟ Transfer

```powershell
python -m jfet transfer --idss 8 --vp -4 --sweep -4 0 --vgs -2 --out outputs/run-8.png
python -m jfet transfer --idss 12 --vp -4 --vgs -2 --out outputs/run-12.png
```

เมื่อ VGS = −2 V และ VP = −4 V กระแสเท่ากับหนึ่งในสี่ของ IDSS จึงได้ 2 mA และ 3 mA ตามลำดับ โปรแกรมเก็บ 201 จุดรวมปลายช่วงทั้งสองด้าน ใช้ `--vgs` เพื่อตรวจค่าเฉพาะจุด ถ้าค่านั้นอยู่นอกช่วงที่เลือกจะพิมพ์ค่าโดยไม่ขยายแกนกราฟ

เปรียบเทียบกราฟ [IDSS = 8 mA](outputs/transfer_curve.png) กับ [IDSS = 12 mA](outputs/transfer_12.png)

### 2. เปรียบเทียบแหล่งจ่าย 15 V และ 6 V

```powershell
python -m jfet bias --idss 8 --vp -4 --vdd 15 --rd 2 --rs 1 --out outputs/run-15v.png
python -m jfet bias --idss 8 --vp -4 --vdd 6 --rd 2 --rs 1 --out outputs/run-6v.png
```

ผลหลักที่ 15 V

```text
SATURATION | Self-bias Q-point
IDQ = 2 mA | VGSQ = -2 V | VDSQ = 9 V
Required VDS >= 2 V | Margin = +7 V
```

ผลหลักที่ 6 V

```text
WARNING | Saturation model not applicable. No valid Q-point reported.
Required VDS >= 2 V (VGS - VP)
```

![วงจรแหล่งจ่าย 6 V ที่ขึ้นคำเตือนและไม่ระบุจุด Q](outputs/low_supply.png)

เมื่อเกณฑ์ไม่ผ่าน จะเห็นเส้นกราฟทั้งสองพร้อมคำเตือนและเกณฑ์แรงดัน โปรแกรมงดทำเครื่องหมายจุดตัดและงดรายงานกระแสทดลองเป็นคำตอบ ดู [วิธีคำนวณอ้างอิง J3–J5](docs/validation.md#j3)

### 3. ลองค่าที่ขอบ saturation

```powershell
python -m jfet bias --idss 9.6 --vp -0.8 --vdd 14 --rd 22 --rs 1 --steps --no-plot
```

ที่ 14 V จะได้ VDS = 0.2 V เท่ากับเกณฑ์พอดีและ Margin = 0 V เมื่อเปลี่ยน VDD เป็น 13.9999999999 V จะขึ้น WARNING ดู [ขั้นตอนตรวจกรณี J10 และผลก่อนกับหลังแก้](docs/validation.md#j10)

### หน่วย ขอบเขต และสถานะ

- ป้อน `--idss` เป็น mA, `--rd` และ `--rs` เป็น kΩ, แรงดันเป็น V โดยพิมพ์เฉพาะตัวเลข
- VP คือ VGS(off) ต้องติดลบ เมื่อ VGS ≤ VP ให้ ID ≈ 0 เมื่อ VGS > 0 โปรแกรมปฏิเสธค่าดังกล่าว
- ใช้แบบจำลอง DC อุดมคติ IG ≈ 0 และ VG ≈ 0 ตรวจ VDS ≥ VGS − VP ไม่คำนวณจุดทำงานจริงนอก saturation
- เมื่อเรียก `python -m jfet` โดยไม่มีคำสั่งย่อยจะรัน `bias` ค่าเริ่มต้น หากไม่ระบุ `--out` จะเขียนทับ `outputs/run.png` เมื่อสร้างกราฟสำเร็จ ใช้ `--no-plot` เพื่อดูตัวเลขอย่างเดียว
- สำหรับคำสั่ง `transfer` และ `bias` รหัสออก `0` คือสำเร็จ, `1` คือเตือนเรื่องขอบเขตแบบจำลอง, `2` คือข้อมูลผิดหรือรันไม่สำเร็จ โปรแกรมจะไม่สร้างกราฟใหม่เมื่ออินพุตผิด
- ดูตัวเลือกเพิ่มเติมด้วย `python -m jfet transfer -h` และ `python -m jfet bias -h`

<a id="project-docs"></a>

## เอกสารโครงการ

| เอกสาร | เนื้อหา |
|---|---|
| [Step 1 · แนวคิดและขอบเขต](docs/ideas.md) | แนวคิดที่เล่าย้อนหลัง 5 ข้อ [ความสามารถขั้นต่ำ สิ่งที่ตัดออก และเหตุผลของผู้ทำโครงงาน](docs/ideas.md#project-scope) |
| [Step 2 · AI Review](docs/ideas.md#ai-review) | ข้อเสนอเรื่องเครื่องหมายจุด Q และการใช้หน่วย พร้อมเหตุผลในการตัดสินใจ |
| [Step 3 · ข้อกำหนด](docs/design.md) | ขอบเขต หน่วย ข้อกำหนดของข้อมูลเข้าและผลลัพธ์ และเกณฑ์ยอมรับ |
| [Step 4 · แผนภาพระบบ](docs/design.md#architecture) | [ภาพขนาดเต็ม](docs/architecture.svg) · [ผลตรวจแผนภาพของผู้ทำโครงงาน](docs/design.md#design-approval) · [ประวัติการอนุมัติแบบ](docs/design.md#design-review) |
| [หลักฐานการตรวจผล](docs/validation.md) | ค่าคาดหมาย ผลจากโปรแกรม ขั้นตอนแทนค่า และคำสั่งรันซ้ำ |
| [คำตอบทบทวนก่อนส่ง](docs/review.md) | คำอธิบายของผู้ทำโครงงานเรื่อง 15 V กับ 6 V และแนวตอบคำถามท้ายใบงาน 5 ข้อ |
| [ซ้อมอธิบายวงจร](docs/practice.md) | คำถามแบบเปิดเฉลยทีละข้อ พร้อมวิธีสาธิตและโจทย์เปลี่ยน RD เป็น 3 kΩ |
| [ชุดทดสอบ](tests/) | รัน `python -m unittest discover -v` ครบ 39 ข้อ รวมชุดหลัก 25 ข้อ [ทดสอบ UI](tests/test_ui.py) 12 ข้อ และ [ตรวจสมการอิสระ](tests/test_reference.py) 2 ข้อ ครอบคลุม 6,720 ชุดพารามิเตอร์กับการตรวจที่ขอบและสองข้างของเกณฑ์ 29,010 ครั้ง |

อ้างอิงสมการและกรณีทดสอบจากใบงาน **ENG29 2121 · Lab 05 — Individual JFET Project** ภาค 2/2569 ส่วนที่ใช้ AI ช่วยร่างและสถานะการตรวจของผู้ทำโครงงานระบุในเอกสารที่เกี่ยวข้อง
