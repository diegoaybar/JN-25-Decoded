// Comprehensive JN-25 codebook with historical and image-derived entries
const codebook = {
    "attack": "12345", "ship": "54321", "now": "98765", "delay": "45678", "submarine": "23456",
    "enemy": "78901", "fleet": "34567", "position": "89012", "report": "56789", "course": "43210",
    "destroyer": "67890", "patrol": "32109", "north": "87654", "south": "21098", "east": "65432",
    "west": "10987", "midnight": "54329", "urgent": "29876", "base": "76543", "contact": "01234",
    "midway": "23456", "united states navy": "24396", "battleship(s)": "31143", "ten": "74412",
    "ka": "47946", "ki": "80586", "ku": "44745", "ke": "83072", "ko": "93443", "sa": "31788",
    "shi": "16598", "su": "74445", "se": "98517", "so": "89211", "ta": "55683", "chi": "85338",
    "tsu": "61137", "te": "18284", "to": "66683", "na": "38628", "ni": "91189", "nu": "72398",
    "ne": "26372", "no": "69718", "ha": "24227", "hi": "46515", "fu": "85203", "he": "36256",
    "ho": "24135", "ma": "67389", "mi": "60666", "mu": "12214", "me": "23548", "mo": "23128",
    "ya": "23498", "yu": "23498"
};

let additive = "67890";
let customAdditive = false;

// Populate codebook display
const codebookList = document.getElementById("codebook-list");
for (let word in codebook) {
    let li = document.createElement("li");
    li.className = "word-chip";
    li.innerHTML = `<span>${word}: ${codebook[word]}</span><span class="tooltip"><span class="tooltiptext">Click to copy</span></span>`;
    li.addEventListener("click", () => navigator.clipboard.writeText(`${word}: ${codebook[word]}`));
    codebookList.appendChild(li);
}

// Non-carrying addition/subtraction
function addNumbers(code, add) {
    let result = "";
    for (let i = 0; i < code.length; i++) {
        let sum = (parseInt(code[i]) + parseInt(add[i % add.length])) % 10;
        result += sum;
    }
    return result;
}

function subtractNumbers(code, add) {
    let result = "";
    for (let i = 0; i < code.length; i++) {
        let diff = (parseInt(code[i]) - parseInt(add[i % add.length]) + 10) % 10;
        result += diff;
    }
    return result;
}

// Toggle custom additive
function toggleAdditive() {
    customAdditive = document.getElementById("custom-additive").checked;
    document.getElementById("additive-input").disabled = !customAdditive;
    if (!customAdditive) {
        additive = "67890";
        document.getElementById("additive-input").value = "";
    }
}

// Update additive
document.getElementById("additive-input").addEventListener("input", (e) => {
    const value = e.target.value.replace(/\D/g, "").slice(0, 5);
    if (value.length === 5) additive = value;
    e.target.value = value;
});

// Encode function
function encodeMessage() {
    let input = document.getElementById("inputMessage").value.toLowerCase().trim();
    let words = input.split(/\s+/);
    let output = "";
    let usedAdditive = customAdditive && additive.length === 5 ? additive : "67890";

    for (let word of words) {
        if (codebook[word]) {
            let encoded = addNumbers(codebook[word], usedAdditive);
            output += encoded + " ";
        } else {
            output += "[unknown] ";
        }
    }

    document.getElementById("output").innerHTML = `Encoded: ${output.trim()} <span class="tooltip"><span class="tooltiptext">Additive: ${usedAdditive}</span></span>`;
}

// Decode function
function decodeMessage() {
    let input = document.getElementById("inputMessage").value.trim();
    let codes = input.split(/\s+/);
    let output = "";
    let usedAdditive = customAdditive && additive.length === 5 ? additive : "67890";

    for (let code of codes) {
        if (code.length === 5 && !isNaN(code)) {
            let decodedNum = subtractNumbers(code, usedAdditive);
            let word = Object.keys(codebook).find(key => codebook[key] === decodedNum) || "[unknown]";
            output += word + " ";
        } else {
            output += "[invalid] ";
        }
    }

    document.getElementById("output").innerHTML = `Decoded: ${output.trim()} <span class="tooltip"><span class="tooltiptext">Additive: ${usedAdditive}</span></span>`;
}

// Morse code decoder (simplified mapping)
const morseToKatakana = {
    ".-": "ア", "-...": "イ", "-.-.": "ウ", "-..": "エ", ".": "オ",
    "..-.": "カ", "--.": "キ", "...": "ク", "....": "ケ", ".....": "コ",
    "-.-": "サ", ".--": "シ", "--.-": "ス", "--..": "セ", "-....": "ソ",
    "..": "タ", "...-": "チ", "....-": "ツ", ".....-": "テ", "------": "ト"
};

function decodeMorse() {
    let input = document.getElementById("morse-input").value.trim().replace(/\s+/g, " ").split(" ");
    let output = "";
    for (let code of input) {
        output += morseToKatakana[code] || "[unknown]";
    }
    document.getElementById("morse-output").textContent = output || "No valid Morse code detected.";
}

// Frequency analysis
function analyzeFrequency() {
    let input = document.getElementById("inputMessage").value.trim().replace(/\s+/g, "");
    let freq = {};
    for (let char of input) {
        freq[char] = (freq[char] || 0) + 1;
    }
    let result = "Frequency Analysis:\n" + Object.entries(freq)
        .sort((a, b) => b[1] - a[1])
        .map(([char, count]) => `${char}: ${count}`)
        .join("\n");
    document.getElementById("frequency-output").classList.remove("hidden");
    document.getElementById("frequency-output").textContent = result;
}