"use strict";
(() => {
  const $ = (id) => document.getElementById(id);
  const el = {
    start:$("startScreen"), quiz:$("quizScreen"), result:$("resultScreen"),
    setList:$("setList"), startButton:$("startButton"), startNotice:$("startNotice"),
    countAll:$("countAll"), countMc:$("countMc"), countOx:$("countOx"), countShort:$("countShort"),
    shuffle:$("shuffleQuestions"), home:$("homeButton"), progress:$("progressText"),
    score:$("scoreText"), progressBar:$("progressBar"), setBadge:$("setBadge"),
    typeBadge:$("typeBadge"), topicBadge:$("topicBadge"), question:$("questionText"),
    answerArea:$("answerArea"), feedback:$("feedback"), feedbackTitle:$("feedbackTitle"),
    correctAnswer:$("correctAnswer"), explanation:$("explanation"), next:$("nextButton"),
    resultScore:$("resultScore"), resultRate:$("resultRate"), retry:$("retryWrongButton"),
    restart:$("restartButton"), wrongSection:$("wrongSection"), wrongList:$("wrongList")
  };

  const state = { selectedSet:null, questions:[], index:0, correct:0, wrong:[], answered:false, activeSet:null };

  const shuffle = (items) => {
    const copy = items.slice();
    for (let i=copy.length-1;i>0;i--) {
      const j=Math.floor(Math.random()*(i+1));
      [copy[i],copy[j]]=[copy[j],copy[i]];
    }
    return copy;
  };

  function activeMode() {
    return document.querySelector('input[name="typeMode"]:checked')?.value || "all";
  }
  function selectedSet() {
    return window.QUIZ_DATA?.sets.find((s)=>s.id===state.selectedSet) || null;
  }
  function filteredQuestions() {
    const set=selectedSet();
    if (!set) return [];
    const mode=activeMode();
    return set.questions.filter((q)=>mode==="all" || q.type===mode);
  }
  function showScreen(screen) {
    [el.start,el.quiz,el.result].forEach((node)=>node.classList.toggle("active",node===screen));
    window.scrollTo({top:0,behavior:"smooth"});
  }
  function renderSets() {
    el.setList.replaceChildren();
    window.QUIZ_DATA.sets.forEach((set,i)=>{
      const label=document.createElement("label");
      label.className="set-option";
      const input=document.createElement("input");
      input.type="radio"; input.name="questionSet"; input.value=set.id;
      input.checked=state.selectedSet===set.id;
      input.addEventListener("change",()=>{state.selectedSet=set.id;renderCounts();});
      const panel=document.createElement("span"); panel.className="set-panel";
      const icon=document.createElement("span"); icon.className="set-icon"; icon.textContent=i===0?"G":"O";
      const copy=document.createElement("span"); copy.className="set-copy";
      const title=document.createElement("strong"); title.textContent=set.title;
      const desc=document.createElement("small"); desc.textContent=set.description;
      const check=document.createElement("span"); check.className="set-check"; check.textContent="✓";
      copy.append(title,desc); panel.append(icon,copy,check); label.append(input,panel); el.setList.append(label);
    });
    renderCounts();
  }
  function renderCounts() {
    const set=selectedSet();
    const qs=set?set.questions:[];
    el.countAll.textContent=qs.length+"문항";
    el.countMc.textContent=qs.filter(q=>q.type==="mc").length+"문항";
    el.countOx.textContent=qs.filter(q=>q.type==="ox").length+"문항";
    el.countShort.textContent=qs.filter(q=>q.type==="short").length+"문항";
    const count=filteredQuestions().length;
    el.startButton.disabled=!set || count===0;
    el.startButton.textContent=!set?"문제 세트를 선택하세요":count===0?"선택한 유형의 문제가 없습니다":count+"문제 풀기 시작";
    el.startNotice.textContent=set&&count===0?"다른 출제 유형을 선택해 주세요":"";
  }
  function displayType(type) {
    return type==="mc"?"객관식":type==="ox"?"OX":"주관식";
  }
  function buildAttempt(source) {
    const q={...source,_source:source};
    if (source.type==="mc") {
      const entries=source.choices.map((text,index)=>({text,correct:index===source.answer}));
      const mixed=shuffle(entries);
      q.choices=mixed.map(x=>x.text);
      q.correctIndex=mixed.findIndex(x=>x.correct);
    }
    return q;
  }
  function startQuiz(sourceQuestions, set, shuffleOrder=true) {
    if (!sourceQuestions.length) return;
    const ordered=shuffleOrder?shuffle(sourceQuestions):sourceQuestions.slice();
    state.questions=ordered.map(buildAttempt);
    state.index=0;state.correct=0;state.wrong=[];state.answered=false;state.activeSet=set;
    showScreen(el.quiz);renderQuestion();
  }
  function renderProgress() {
    const total=state.questions.length;
    el.progress.textContent=(state.index+1)+" / "+total;
    el.score.textContent="정답 "+state.correct;
    el.progressBar.style.width=(state.index/total*100)+"%";
  }
  function makeChoiceButton(label,text,index,type) {
    const button=document.createElement("button");
    button.type="button";button.className="answer-btn";
    const number=document.createElement("span");number.className="answer-index";
    const content=document.createElement("span");content.textContent=text;
    if(type==="mc"){number.textContent=label;button.append(number,content);}
    else button.textContent=text;
    button.addEventListener("click",()=>answer(index));
    return button;
  }
  function renderQuestion() {
    const q=state.questions[state.index];state.answered=false;
    renderProgress();
    el.setBadge.textContent=state.activeSet.title;
    el.typeBadge.textContent=displayType(q.type);
    el.topicBadge.textContent=q.week||q.topic||"";
    el.question.textContent=q.question;
    el.answerArea.replaceChildren();
    if(q.type==="mc"){
      const list=document.createElement("div");list.className="answers";
      q.choices.forEach((choice,i)=>list.append(makeChoiceButton(["①","②","③","④","⑤","⑥","⑦","⑧"][i]||String(i+1),choice,i,"mc")));
      el.answerArea.append(list);
    } else if(q.type==="ox"){
      const list=document.createElement("div");list.className="answers ox-grid";
      ["O","X"].forEach((choice,i)=>list.append(makeChoiceButton("",choice,i,"ox")));
      el.answerArea.append(list);
    } else {
      const form=document.createElement("form");form.className="short-form";
      const input=document.createElement("input");input.type="text";input.autocomplete="off";input.placeholder="정답을 입력하세요";input.setAttribute("aria-label","정답 입력");
      const submit=document.createElement("button");submit.type="submit";submit.className="btn primary";submit.textContent="정답 확인";
      form.addEventListener("submit",(event)=>{event.preventDefault();if(input.value.trim())answer(input.value);else input.focus();});
      form.append(input,submit);el.answerArea.append(form);input.focus();
    }
    el.feedback.hidden=true;el.feedback.classList.remove("wrong");el.next.hidden=true;
  }
  function answerLabel(q) {
    if(q.type==="mc") return q.choices[q.correctIndex];
    if(q.type==="ox") return q.answer?"O":"X";
    return String(q.answer);
  }
  function normalize(value) {
    return String(value??"").toLowerCase().replace(/[​-‍﻿]/g,"").replace(/\s+/g,"").replace(/[`"'‘’“”.,:;!?()[\]{}]/g,"");
  }
  function shortMatches(input, answerText) {
    const candidates=[answerText];
    const paren=answerText.match(/\((?:또는|or)?\s*([^)]*)\)/i);
    if(paren)candidates.push(paren[1]);
    candidates.push(answerText.replace(/\s*\([^)]*\)/g,""));
    answerText.split(/또는|\bor\b|\//i).forEach(x=>candidates.push(x));
    return candidates.some(candidate=>normalize(candidate)===normalize(input));
  }
  function answer(value) {
    if(state.answered)return;
    const q=state.questions[state.index];
    let correct=false, selectedText="";
    if(q.type==="mc"){const index=Number(value);if(!Number.isInteger(index)||index<0||index>=q.choices.length)return;correct=index===q.correctIndex;selectedText=q.choices[index];}
    else if(q.type==="ox"){const index=Number(value);if(index!==0&&index!==1)return;correct=(index===0)===q.answer;selectedText=index===0?"O":"X";}
    else {selectedText=String(value).trim();correct=shortMatches(selectedText,String(q.answer));}
    state.answered=true;
    if(correct)state.correct++;else state.wrong.push({question:q,selected:selectedText});
    if(q.type!=="short"){
      const buttons=el.answerArea.querySelectorAll(".answer-btn");
      buttons.forEach((button,i)=>{button.disabled=true;if(q.type==="mc"&&i===q.correctIndex)button.classList.add("correct");if(q.type==="ox"&&((i===0)===q.answer))button.classList.add("correct");if(i===Number(value)&&!correct)button.classList.add("wrong");});
    } else {
      const input=el.answerArea.querySelector("input"),button=el.answerArea.querySelector("button");
      if(input)input.disabled=true;if(button)button.disabled=true;
    }
    el.feedback.classList.toggle("wrong",!correct);
    el.feedbackTitle.textContent=correct?"정답입니다":"아쉽지만 오답입니다";
    el.correctAnswer.textContent="정답: "+answerLabel(q);
    el.explanation.textContent=q.explanation?"해설: "+q.explanation:"";
    el.feedback.hidden=false;el.next.hidden=false;
    el.next.textContent=state.index===state.questions.length-1?"결과 보기":"다음 문제";
    el.score.textContent="정답 "+state.correct;
  }
  function renderResults() {
    const total=state.questions.length,rate=Math.round(state.correct/total*100);
    el.resultScore.textContent=state.correct+" / "+total;
    el.resultRate.textContent="정답률 "+rate+"% · "+state.activeSet.title;
    el.retry.disabled=state.wrong.length===0;
    el.retry.textContent=state.wrong.length?"틀린 "+state.wrong.length+"문제 다시 풀기":"틀린 문제가 없습니다";
    el.wrongList.replaceChildren();
    if(!state.wrong.length){const p=document.createElement("p");p.className="empty-state";p.textContent="모든 문제를 맞혔습니다";el.wrongList.append(p);}
    state.wrong.forEach(({question:q,selected})=>{
      const li=document.createElement("li");
      const title=document.createElement("p");title.className="wrong-q";title.textContent=q.question;
      const answer=document.createElement("p");answer.className="wrong-a";answer.textContent="내 답: "+selected+" · 정답: "+answerLabel(q);
      const exp=document.createElement("p");exp.className="wrong-exp";exp.textContent=q.explanation?"해설: "+q.explanation:"";
      li.append(title,answer,exp);el.wrongList.append(li);
    });
    el.wrongSection.hidden=false;showScreen(el.result);
  }
  el.startButton.addEventListener("click",()=>{const set=selectedSet();const qs=filteredQuestions();if(!set||!qs.length)return;startQuiz(qs,set,el.shuffle.checked);});
  el.home.addEventListener("click",()=>showScreen(el.start));
  el.restart.addEventListener("click",()=>showScreen(el.start));
  el.next.addEventListener("click",()=>{if(!state.answered)return;if(state.index<state.questions.length-1){state.index++;renderQuestion();}else renderResults();});
  el.retry.addEventListener("click",()=>{if(!state.wrong.length)return;const wrong=state.wrong.map(x=>x.question._source||x.question);startQuiz(wrong,state.activeSet,true);});
  document.addEventListener("change",(event)=>{if(event.target.name==="typeMode")renderCounts();});
  document.addEventListener("keydown",(event)=>{
    if(!el.quiz.classList.contains("active"))return;
    if(event.key==="Enter"&&state.answered){
      event.preventDefault();
      if(state.index<state.questions.length-1){state.index++;renderQuestion();}else renderResults();
      return;
    }
    if(state.answered)return;
    const q=state.questions[state.index];
    if(q.type==="mc"&&/^[1-8]$/.test(event.key))answer(Number(event.key)-1);
    if(q.type==="ox"&&event.key.toLowerCase()==="o")answer(0);
    if(q.type==="ox"&&event.key.toLowerCase()==="x")answer(1);
  });
  document.addEventListener("quiz-data-ready",()=>{state.selectedSet=window.QUIZ_DATA.sets[0]?.id||null;renderSets();});
  document.addEventListener("quiz-data-error",()=>{el.startNotice.textContent="문제 데이터를 불러오지 못했습니다. 최신 브라우저에서 다시 열어주세요";});
  if(window.QUIZ_DATA){state.selectedSet=window.QUIZ_DATA.sets[0]?.id||null;renderSets();}
})();