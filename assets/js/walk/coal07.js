/* COAL Lab 07: a tour of the 8086 trainer kit, following what happens from power-on to a running program */
(function () {
  const { text, note } = CK;
  const PARTS = { cpu: [250, 110, 110, 54, "8086 CPU", "4.9152 MHz"], rom: [60, 30, 120, 50, "Monitor ROM", "64 KB"], ram: [60, 110, 120, 50, "RAM", "64 KB"],
    lcd: [420, 30, 150, 50, "LCD 16 × 2", "display"], keys: [420, 110, 150, 50, "Keypad", "16 data + 10 function"], ppi: [60, 200, 120, 50, "8255 PPI", "parallel ports"],
    dev: [230, 200, 150, 50, "7-seg · dot matrix", "on-board projects"], ser: [420, 200, 150, 50, "8251 serial", "RS-232 to a PC"] };
  const TOUR = [
    ["Power on: the CPU starts the monitor", "At reset the 8086 begins executing from the top of memory, where the monitor program in ROM lives.", ["cpu", "rom"]],
    ["The monitor shows its message", "It initialises the LCD and waits for keys. Everything you do in kit mode goes through this program.", ["rom", "lcd"]],
    ["Keys choose addresses and data", "AD and DA with the hex keys tell the monitor which RAM address to change and what byte to store.", ["keys", "rom", "ram"]],
    ["Your program lives in RAM", "Machine code typed at 0000:1000 sits in the 64 KB RAM, beside the stack and the interrupt vectors at the bottom.", ["ram"]],
    ["STP and GO hand the CPU to your code", "The monitor loads CS:IP with your address and lets the CPU run one instruction (STP) or many (GO, until INT 3).", ["cpu", "ram"]],
    ["OUT drives the hardware", "OUT to the 8255's ports switches segments of the 7-segment display or LEDs of the dot matrix.", ["cpu", "ppi", "dev"]],
    ["PC mode uses the serial port", "With jumper P1 moved, the monitor talks to a terminal program on a PC through the 8251 and RS-232: commands are typed on the PC.", ["cpu", "ser"]],
  ];
  StepLab.mount(document.getElementById("walk"), {
    stages: [{ id: "t", label: "Tour of the board" }],
    legend: [["on", "Part taking part in this step"]],
    build() {
      return TOUR.map(([title, txt, hot]) => {
        let s = '<path d="M180 55H250M180 135H250M305 110V84M360 137H420M305 164V200M180 225H230M380 225H420M305 84V55H420M360 135H420" class="wire"/>';
        s += '<rect x="20" y="10" width="580" height="260" rx="14" class="ck-board"/>';
        Object.entries(PARTS).forEach(([k, [x, y, w, h, t, sub]]) => s += `<g class="fx-box ${hot.includes(k) ? "on p" : "dim2"}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8"/><text x="${x + w / 2}" y="${y + h / 2 - 8}" class="fx-bt">${t}</text><text x="${x + w / 2}" y="${y + h / 2 + 10}" class="ck-s">${sub}</text></g>`);
        return { stage: "t", title, text: txt, view: FX.svg(620, 280, s, 620) };
      });
    }
  });
})();
