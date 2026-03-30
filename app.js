document.addEventListener("DOMContentLoaded", function () {
/* ===================== TIMER WHEEL PICKER ===================== */

/* ===================== TIMER WHEEL PICKER ===================== */

let selectedTime = 30;

const wheel = document.getElementById("wheelTimer");

wheel.addEventListener("scroll", () => {

  const items = [...wheel.querySelectorAll("[data-value]")];

  let closest = null;
  let closestOffset = Infinity;

  const center =
    wheel.getBoundingClientRect().top +
    wheel.offsetHeight / 2;

  items.forEach(item => {

    const itemCenter =
      item.getBoundingClientRect().top +
      item.offsetHeight / 2;

    const offset =
      Math.abs(center - itemCenter);

    if(offset < closestOffset) {

      closestOffset = offset;
      closest = item;

    }

  });

  items.forEach(el =>
    el.classList.remove("selected")
  );

  closest.classList.add("selected");

  selectedTime =
    parseInt(closest.dataset.value);

});
/* ===================== STORAGE ===================== */

const SAVE_KEY = "curiosityFinderSaveData";

/* ===================== GAME STATE ===================== */

let players = [];
let leaderIndex = 0;

let diceRolled = false;
let roundActive = false;

let stealOrder = [];
let attemptIndex = 0;

let currentQuestion = null;
let currentQuestionID = null;
let currentDifficulty = null;
let currentTopic = null;

let timerInterval = null;
let currentTime = 0;


/* ===================== QUESTION BANK (sample set) ===================== */

const questions = {

anatomy:{
easy:[
{id:"an_e1",q:"Largest artery in the body?",a:"Aorta"},
{id:"an_e2",q:"How many chambers does the heart have?",a:"Four"},
{id:"an_e3",q:"Which chamber pumps blood to the lungs?",a:"Right ventricle"}
],
medium:[
{id:"an_m1",q:"Valve between right atrium and ventricle?",a:"Tricuspid valve"}
],
hard:[
{id:"an_h1",q:"Damage to chordae tendineae affects which valves?",a:"AV valves"}
]
},

physiology:{easy:[],medium:[],hard:[]},
nutrition:{easy:[],medium:[],hard:[]},
medical:{easy:[],medium:[],hard:[]}

};


/* ===================== TIER SYSTEM ===================== */

function getTier(score){

if(score < 40) return "Volunteer";
if(score < 100) return "Tech";
if(score < 150) return "Nurse Intern";
if(score < 200) return "Staff Nurse";

return "Charge Nurse 🏆";

}


/* ===================== SAVE / LOAD ===================== */

function saveGame(){

const saveData = {

players: players.map(p=>({
name:p.name,
score:p.score,
completed:Array.from(p.completed)
})),

leaderIndex

};

localStorage.setItem(SAVE_KEY, JSON.stringify(saveData));

}


function loadGame(){

const data = localStorage.getItem(SAVE_KEY);

if(!data) return false;

const parsed = JSON.parse(data);

players = parsed.players.map(p=>({
name:p.name,
score:p.score,
completed:new Set(p.completed || [])
}));

leaderIndex = parsed.leaderIndex;

return true;

}


/* ===================== PLAYER SETUP ===================== */

const playerCountSelect =
document.getElementById("playerCount");

const nameInputsDiv =
document.getElementById("nameInputs");

function generateNameInputs(){

const count=parseInt(playerCountSelect.value);

nameInputsDiv.innerHTML="";

for(let i=0;i<count;i++){

nameInputsDiv.innerHTML+=`
<div class="field">
<label>Player ${i+1} Name</label>
<input type="text" id="playerName${i}">
</div>
`;

}

}

playerCountSelect.addEventListener("change",generateNameInputs);
generateNameInputs();


/* ===================== START GAME ===================== */

document.getElementById("startGame").onclick=function(){

players=[];

const count=parseInt(playerCountSelect.value);

for(let i=0;i<count;i++){

const name=
document.getElementById(`playerName${i}`).value.trim()
||`Player ${i+1}`;

players.push({
name,
score:0,
completed:new Set()
});

}

leaderIndex=0;

document.getElementById("setupScreen").style.display="none";
document.getElementById("gameScreen").style.display="block";

updateUI();
saveGame();

};


/* ===================== LOAD SAVE ===================== */

if(loadGame()){

document.getElementById("setupScreen").style.display="none";
document.getElementById("gameScreen").style.display="block";

updateUI();

}


/* ===================== UI UPDATE ===================== */

function updateUI(){

document.getElementById("leaderDisplay").textContent =
players[leaderIndex].name;

const board=document.getElementById("scoreboard");

board.innerHTML="";

players.forEach(p=>{

board.innerHTML+=`
<tr>
<td>${p.name}</td>
<td style="text-align:center;">${p.score}</td>
<td style="text-align:right;">${getTier(p.score)}</td>
</tr>
`;

});

}


/* ===================== TIMER ===================== */

function startTimer(seconds){

clearInterval(timerInterval);

currentTime=seconds;

document.getElementById("timerDisplay").textContent=currentTime+"s";

timerInterval=setInterval(()=>{

currentTime--;

document.getElementById("timerDisplay").textContent=currentTime+"s";

if(currentTime<=0){

clearInterval(timerInterval);
moveNext();

}

},1000);

}


/* ===================== ROLL DICE ===================== */

document.getElementById("rollDice").onclick=function(){

if(diceRolled) return;

const activePlayers=
players.map((p,i)=>({...p,index:i}))
.filter(p=>p.index!==leaderIndex);

let rolls=activePlayers.map(p=>({

index:p.index,
roll:(Math.floor(Math.random()*6)+1)+
(Math.floor(Math.random()*6)+1)

}));

rolls.sort((a,b)=>b.roll-a.roll);

stealOrder=rolls.slice(0,2);

const list=document.getElementById("diceResults");

list.innerHTML="";

rolls.forEach((p,i)=>{

let label="(Standby)";
if(i===0) label="(Answering)";
if(i===1) label="(Backup)";

list.innerHTML+=
`<li>${players[p.index].name}: ${p.roll} ${label}</li>`;

});

attemptIndex=0;
diceRolled=true;

};


/* ===================== START ROUND (MASTERED FILTER ACTIVE) ===================== */

document.getElementById("startRound").onclick=function(){

if(!diceRolled||roundActive) return;

currentTopic=
document.getElementById("topicSelect").value;

currentDifficulty=
document.getElementById("difficultySelect").value;

const answeringPlayerIndex=
stealOrder[0].index;

const pool=
questions[currentTopic][currentDifficulty];

/* FILTER OUT MASTERED QUESTIONS */

const remaining=
pool.filter(q=>
!players[answeringPlayerIndex].completed.has(q.id)
);

if(!remaining.length){

document.getElementById("questionText").textContent=
"No remaining questions for this player in this category.";

return;

}

/* RANDOM PICK FROM REMAINING */

currentQuestion=
remaining[Math.floor(Math.random()*remaining.length)];

currentQuestionID=currentQuestion.id;

document.getElementById("questionText").textContent=
currentQuestion.q;

roundActive=true;

startTimer(selectedTime);

};


/* ===================== MARK CORRECT ===================== */

document.getElementById("markCorrect").onclick=function(){

if(!roundActive) return;

clearInterval(timerInterval);

const idx=stealOrder[attemptIndex].index;

players[idx].score+=
currentDifficulty==="easy"?10:
currentDifficulty==="medium"?20:25;

/* REMOVE QUESTION FOR THAT PLAYER ONLY */

players[idx].completed.add(currentQuestionID);

saveGame();

if(players[idx].score>=200){

alert(players[idx].name+
" is now the Charge Nurse and wins the game! 🏆");

}

nextLeader();

};


/* ===================== MARK INCORRECT ===================== */

document.getElementById("markIncorrect").onclick=function(){

if(!roundActive) return;

clearInterval(timerInterval);
moveNext();

};


/* ===================== MOVE NEXT ===================== */

function moveNext(){

attemptIndex++;

if(attemptIndex>=stealOrder.length){

nextLeader();

}else{

startTimer(20);

}

}


/* ===================== NEXT LEADER ===================== */

function nextLeader(){

clearInterval(timerInterval);

leaderIndex=(leaderIndex+1)%players.length;

diceRolled=false;
roundActive=false;
attemptIndex=0;

document.getElementById("diceResults").innerHTML="";
document.getElementById("questionText").textContent="";
document.getElementById("timerDisplay").textContent="";
document.getElementById("leaderAnswerBox").textContent="";

updateUI();
saveGame();

}


/* ===================== SESSION RESET ===================== */

document.getElementById("newSessionBtn").onclick=function(){

clearInterval(timerInterval);

diceRolled=false;
roundActive=false;
attemptIndex=0;

stealOrder=[];
currentQuestion=null;

leaderIndex=0;

document.getElementById("diceResults").innerHTML="";
document.getElementById("questionText").textContent="";
document.getElementById("timerDisplay").textContent="";
document.getElementById("leaderAnswerBox").textContent="";

updateUI();

};


/* ===================== FULL RESET ===================== */

document.getElementById("resetAllBtn").onclick=function(){

localStorage.removeItem(SAVE_KEY);
location.reload();

};


/* ===================== REVEAL ANSWER ===================== */

document.getElementById("revealForLeader").onclick=function(){

if(!currentQuestion) return;

document.getElementById("leaderAnswerBox").textContent=
"Correct Answer: "+currentQuestion.a;

};

});