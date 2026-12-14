# ตรวจผลการคำนวณ · Lab 05

## Step 7

ผู้ทำโครงงานรันโปรแกรมด้วยตนเองและรายงานผลทั้งสี่กรณีในคอลัมน์ Observed ด้านล่าง AI ช่วยจัดตารางและเรียบเรียงวิธีคำนวณอ้างอิง ผลของการรันตรวจเพิ่มเติมแยกไว้ในตารางถัดไป

ใช้ IDSS = 8 mA และ VP = −4 V ทุกกรณี สำหรับวงจร Self-Bias กำหนด RD = 2 kΩ และ RS = 1 kΩ โดยเปลี่ยนเฉพาะ VDD ระหว่าง J4 กับ J5

| Case | Input | Expected จากสมการ | Observed จากผู้ทำโครงงาน | PASS/FAIL |
|---|---|---|---|---|
| J1 | VGS = 0 V | ID = 8(1 − 0)² = 8 mA | ID = 8 mA | PASS |
| [J3](#j3) | VGS = −2 V | ID = 8(1 − 0.5)² = 2 mA | ID = 2 mA | PASS |
| [J4](#j4) | VDD = 15 V | IDQ = 2 mA, VGSQ = −2 V, VDSQ = 9 V ≥ 2 V | IDQ = 2 mA, VGSQ = −2 V, VDSQ = 9 V, Saturation, Margin +7 V | PASS |
| [J5](#j5-และ-j7) | VDD = 6 V | VDS ทดลอง = 0 V < 2 V จึงต้องเตือน | โปรแกรมแสดงคำเตือนว่าไม่ผ่านเงื่อนไข Saturation | PASS |

> ผลการทดลองสอดคล้องกับสมการทางทฤษฎี

## ผลการรัน CLI เพิ่มเติม

AI รันคำสั่งท้ายเอกสารบน Windows ด้วย Python 3.12.10 และ Matplotlib 3.11.2 วันที่ 14 ธันวาคม 2569

ทุกกรณีเริ่มด้วย IDSS = 8 mA, VP = −4 V กรณี Self-Bias ใช้ VDD = 15 V, RD = 2 kΩ, RS = 1 kΩ ยกเว้นค่าที่ระบุในตาราง ตรวจตัวเลขด้วยค่าคลาดเคลื่อนสัมบูรณ์ไม่เกิน 0.000001 ในหน่วยที่แสดง และตรวจสถานะตรงตามเงื่อนไข กรณีที่ต้องเตือนหรือปฏิเสธถือว่าผ่านเมื่อโปรแกรมทำเช่นนั้นจริง

| Case | Input | Expected | Observed จาก CLI | ผล |
|---|---|---|---|---|
| J1 | VGS = 0 V | ID = IDSS | 8 mA · SHOCKLEY | PASS |
| J2 | VGS = −4 V | ID = 0 mA | 0 mA · CUTOFF | PASS |
| J3 | VGS = −2 V | ID = 2 mA | 2 mA · SHOCKLEY | PASS |
| J4 | VDD = 15 V | 2 mA, −2 V, 9 V ผ่านเกณฑ์ | IDQ = 2 mA, VGSQ = −2 V, VDSQ = 9 V · SATURATION | PASS |
| J5 | VDD = 6 V | VDS ทดลอง 0 V < 2 V ต้องเตือน | WARNING · Required VDS >= 2 V · ไม่มีเครื่องหมายจุดตัดหรือค่า Q · exit 1 | PASS |
| J6a | VP = 0 V | ปฏิเสธ VP | `VP must be finite and < 0 V for an N-channel JFET` · exit 2 | PASS |
| J6b | VGS = +0.1 V | ปฏิเสธ VGS | `VGS must be finite and <= 0 V` · exit 2 | PASS |
| J7 | VDD = 8 V | ผ่านที่ VDS = 2 V | SATURATION · ส่วนต่าง 0 V | PASS |
| J8 | IDSS = 12 mA, VGS = −2 V | กระแส 3 mA ปลายกราฟ 12 mA | 3 mA · ที่ 0 V ได้ 12 mA | PASS |
| J9 | IDSS = 14.8 mA, VP = −7.4 V, VDD = 11.1 V, RD = RS = 1 kΩ | 3.7 mA, −3.7 V, 3.7 V ผ่านพอดี | เดิมเตือนผิด หลังแก้ได้ SATURATION และส่วนต่าง 0 V | FAIL → PASS |

## J3

ที่ VGS = −2 V ค่าอยู่ในช่วง −4 ถึง 0 V จึงใช้สมการ Shockley ภายใต้สมมติฐาน saturation ได้

```text
ID = IDSS (1 − VGS / VP)²
   = 8 (1 − (−2) / (−4))²
   = 8 (0.5)²
   = 2 mA
```

เปลี่ยน IDSS เป็น 12 mA คง VP และ VGS เดิม จะได้ 12 × 0.25 = 3 mA ตาม J8

เปรียบเทียบกราฟ 201 จุดที่ [IDSS = 8 mA](../outputs/transfer_curve.png) และ [IDSS = 12 mA](../outputs/transfer_12.png)

## J4

คำนวณอ้างอิงด้วยการแก้สมการกำลังสองแยกจากวิธีแบ่งครึ่งช่วงในโปรแกรม ให้ I แทนค่าตัวเลขของ ID ในหน่วย mA เมื่อ RS = 1 kΩ จะได้ VGS = −I ในหน่วย V

```text
I = 8 (1 − I / 4)²
0 = I² − 10I + 16
0 = (I − 2)(I − 8)
```

- I = 8 mA ให้ VGS = −8 V ต่ำกว่า VP = −4 V จึงอยู่นอกช่วงที่ใช้สมการกำลังสอง ที่แรงดันนี้แบบจำลองให้ cutoff
- I = 2 mA ให้ VGS = −2 V อยู่ในช่วง จึงใช้ตรวจแรงดันคร่อมต่อได้

```text
VG  ≈ 0 V
VS  = 2 × 1 = 2 V
VD  = 15 − 2 × 2 = 11 V
VDS = 11 − 2 = 9 V
VGS − VP = −2 − (−4) = 2 V
9 V ≥ 2 V   →   saturation, margin = +7 V
```

[วงจรและจุดทำงานที่ VDD = 15 V](../outputs/self_bias.png)

## J5 และ J7

เปลี่ยนแค่ VDD จุดตัดระหว่างเส้น self-bias กับกราฟ Shockley ยังคงเดิม เพราะสมการทั้งสองไม่มี VDD แต่เงื่อนไข saturation ต้องใช้ VDS

- J5 ที่ 6 V ได้ VDS ทดลอง = 6 − 2(2 + 1) = 0 V จึงต่ำกว่า 2 V ห้ามสรุปว่ากระแสจริงเท่ากับ 2 mA กรณีนี้ต้องใช้แบบจำลองนอกเขต saturation จึงจะหาจุดทำงานได้
- J7 ที่ 8 V ได้ VDS = 8 − 2(2 + 1) = 2 V ซึ่งผ่านเงื่อนไขเท่ากับพอดี

[กราฟเตือนที่ VDD = 6 V](../outputs/low_supply.png)

## J9

ที่ ID = 3.7 mA จะได้ VGS = −3.7 V และ ID = 14.8 × (1 − 0.5)² = 3.7 mA ตรงกัน แรงดัน VDS = 11.1 − 3.7 − 3.7 = 3.7 V เท่ากับเกณฑ์พอดี แต่การลบด้วยเลขทศนิยมฐานสองได้ 3.6999999999999993 V โปรแกรมเดิมจึงเตือนผิด แก้โดยเทียบที่ขอบด้วย `math.isclose` ด้วยความคลาดเคลื่อนสัมพัทธ์ 10⁻¹⁴ และทดสอบเพิ่มว่าถ้าลด VDD ลงอีก 10⁻¹⁰ V ต้องยังเตือน

## ตรวจซ้ำด้วยสมการอีกวิธี

[ชุดทดสอบอิสระ](../tests/test_reference.py) ตรวจวิธีแบ่งครึ่งช่วงกับรากบวกของสมการกำลังสอง โดยให้ x = √(ID/IDSS) ในช่วง 0 ถึง 1 จึงถอดรากทางฝั่งบวกได้

```text
k = IDSS·RS / (−VP)
x = 1 − kx²
x = 2 / (1 + √(1 + 4k))
ID = IDSS·x²
```

ตรวจสถานะจากแหล่งจ่ายโดยตรงได้อีกทาง เมื่อนำ VGS = −ID·RS ไปแทนใน VDS ≥ VGS − VP พจน์แรงดันคร่อม RS จะหักล้างกัน

```text
VDD − ID·RD − ID·RS ≥ −ID·RS − VP
VDD ≥ ID·RD − VP
```

สำหรับ J4 แรงดันแหล่งจ่ายขั้นต่ำจึงเป็น 2 × 2 − (−4) = **8 V** ค่า RS ยังมีผลต่อกระแส ID ที่นำมาใช้ในสมการนี้

รัน `python -m unittest tests.test_reference -v` เพื่อเทียบ ID, VGS, VDS, ส่วนต่างแรงดัน และสถานะ ผ่านทั้ง **6,720 ชุด** จาก IDSS 8 ค่า × VP 6 ค่า × RS 7 ค่า × RD 4 ค่า × VDD 5 ค่า ค่าตัวเลขต้องคลาดเคลื่อนไม่เกิน 10⁻¹⁰ ในหน่วยที่ใช้ และสถานะต้องตรงกัน การเปรียบเทียบในกรณีเตือนใช้กระแสทดลองภายในเท่านั้น

## รันซ้ำ

ใช้ Python ในสภาพแวดล้อมที่ติดตั้งตาม [README](../README.md) หรือแทน `python -m jfet` ด้วย `.\lab05.cmd` บน Windows

```powershell
python -m jfet transfer --vgs 0 --no-plot
python -m jfet transfer --vgs -4 --no-plot
python -m jfet transfer --vgs -2 --out outputs/run-j3.png
python -m jfet bias --vdd 15 --out outputs/run-j4.png
python -m jfet bias --vdd 6 --out outputs/run-j5.png
python -m jfet transfer --vp 0 --no-plot
python -m jfet transfer --vgs 0.1 --no-plot
python -m jfet bias --vdd 8 --no-plot
python -m jfet transfer --idss 12 --vgs -2 --out outputs/run-j8.png
python -m jfet bias --idss 14.8 --vp -7.4 --vdd 11.1 --rd 1 --rs 1 --no-plot
python -m unittest discover -v
```

ดู [คำตอบทบทวนก่อนส่งและหลักฐานสำหรับแต่ละเกณฑ์](review.md)
