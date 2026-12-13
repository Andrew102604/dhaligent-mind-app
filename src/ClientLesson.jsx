import React, { useEffect, useState } from 'react';
import Discussion from './Discussion.jsx';
import LessonGame from './LessonGame.jsx';
import LessonSim from './LessonSim.jsx';
import {PHASES, HEART_COUNT, RETRY_WAIT_SECONDS} from './mechanics.js';
import STORY_CONTENT from './story_content.js';
export default function ClientLesson({ lesson, lessonNumber, phase, onDone }) {
  const [step,setStep] = useState(0);
  const [mistakes,setMistakes] = useState(0);
  const [hearts,setHearts] = useState(HEART_COUNT);
  const [wait,setWait] = useState(0);
  const [quizAnswers,setQuizAnswers] = useState({});
  const [quizIndex,setQuizIndex] = useState(0);
  const [checked,setChecked] = useState(false);
  const [videoError,setVideoError] = useState(false);
  const quiz = lesson.quiz || [];
  // The Story activity is a video for every lesson (no read-aloud / mic).
  const storyVideo = {
    1: 'videos/story-lesson-1.mp4',
    2: 'videos/story-lesson-2.mp4',
    3: 'videos/story-lesson-3.mp4',
    4: 'videos/story-lesson-4.mp4',
    5: 'videos/story-lesson-5.mp4',
    6: 'videos/story-lesson-6.mp4',
    7: 'videos/story-lesson-7.mp4',
    8: 'videos/story-lesson-8.mp4',
    9: 'videos/story-lesson-9.mp4',
    10: 'videos/story-lesson-10.mp4'
  }[lessonNumber] || '';
  const storyVideoUrl = storyVideo ? `${import.meta.env.BASE_URL}${storyVideo.replace(/^\//, '')}` : '';
  const phaseData = [lesson.game, storyVideo ? [storyVideo] : lesson.storyEnglish, lesson.discussion, lesson.simulation, lesson.quiz][phase] || [];
  const phaseMeta = [
    ['🎮', 'Game', 'Worth 10 points'],
    ['📖', 'Story', 'Worth 10 points'],
    ['💬', 'Discussion', 'Worth 5 points'],
    ['🧪', 'Simulation', 'Worth 10 points'],
    ['📝', 'Quiz', 'Worth 15 points']
  ][phase] || ['📚', 'Activity', ''];
  const titleLine = lessonNumber === 1 ? (STORY_CONTENT[0]?.tb || lesson.title) : (lesson.storyTitle || lesson.title);
  useEffect(()=>{setStep(0);setMistakes(0);setHearts(HEART_COUNT);setWait(0);setQuizAnswers({});setQuizIndex(0);setChecked(false);setVideoError(false)},[lessonNumber,phase]);
  useEffect(()=>{if(!wait)return;const id=setTimeout(()=>setWait(s=>{if(s<=1){setHearts(HEART_COUNT);setStep(0);return 0}return s-1}),1000);return()=>clearTimeout(id)},[wait]);
  const wrongMove = () => { if(wait>0)return; setMistakes(v=>v+1); setHearts(h=>{const n=h-1;if(n<=0){setWait(RETRY_WAIT_SECONDS);setStep(0);return 0}return n}); };
  const finish = (raw=0, miss=mistakes) => onDone(miss,raw);
  const quizDone = quiz.length > 0 && quiz.every((_,i)=>quizAnswers[i] !== undefined);
  const quizScore = quiz.length ? quiz.reduce((n,q,i)=>n+(quizAnswers[i]===q.answer?1:0),0)/quiz.length*15 : 0;
  const currentQuiz = quiz[quizIndex];
  const correctCount = quiz.reduce((n,q,i)=>n+(quizAnswers[i]===q.answer?1:0),0);
  const sectionHeading = (emoji,heading,desc) => <div className="client-lesson-head"><span className="client-lesson-icon">{emoji}</span><div><p className="client-kicker">LESSON {lessonNumber} · {PHASES[phase].toUpperCase()}</p><h2>{heading}</h2>{desc&&<p className="client-muted">{desc}</p>}</div></div>;
  const taskList = phase===0 ? lesson.game : lesson.simulation;
  if (phase===3) return <LessonSim lessonNumber={lessonNumber} title={lesson.title} onDone={(miss)=>finish(0,miss)}/>;
  if (phase===0) return <LessonGame lessonNumber={lessonNumber} onDone={(miss)=>finish(0,miss)}/>;
  if (phase===2) return <Discussion lessonNumber={lessonNumber} title={lesson.title} onDone={finish}/>;
  if (!phaseData.length) return <section className="client-lesson">
    <div className="client-lesson-head"><span className="client-lesson-icon">{phaseMeta[0]}</span><div><p className="client-kicker">LESSON {lessonNumber} · {phaseMeta[1].toUpperCase()}</p><h2>{phaseMeta[1]}</h2><p className="client-muted">{phaseMeta[2]}</p></div></div>
    <div className="client-sim-stage"><div className="client-sim-plant" aria-hidden="true">🌱</div>
      {phase===0&&<><div className="client-heart-row" aria-label={`${HEART_COUNT} game hearts`}>{Array.from({length:HEART_COUNT},(_,i)=><span key={i} className="heart-on">♥</span>)}</div><p className="client-muted">Game rule: 5 hearts. A wrong move removes one heart. If all hearts or the allowed time/chances run out, the retry wait is 1 minute.</p></>}
      <h3>Content coming soon</h3><p>The learning materials for this activity have not been provided yet. This section is intentionally empty and will be populated when the approved lesson content is available.</p><p className="client-muted">No points will be awarded and this activity cannot be marked complete until its content is added.</p></div>
  </section>;

  return <section className="client-lesson">
    {phase===1 && storyVideo && <>
      {sectionHeading('📖',titleLine,'Watch the story video, then finish this Story activity.')}
      <div className="client-story-video-wrap">
        <div className="client-story-video-heading">
          <h3>🎬 Watch the Lesson {lessonNumber} Story</h3>
          <p>Play the video below. You can pause, replay, or watch it in full screen.</p>
        </div>
        <video
          key={storyVideoUrl}
          className="client-story-video"
          controls
          playsInline
          preload="auto"
          src={storyVideoUrl}
          aria-label={`Lesson ${lessonNumber} story video`}
          onError={() => setVideoError(true)}
          onLoadedData={() => setVideoError(false)}
        >
          Your browser does not support HTML video. Please use a modern browser to watch this story.
        </video>
        {videoError && <p role="alert" className="client-muted">Dili ma-load ang video. Kung bag-o pa gi-install ang app, ablihi kini nga naay internet ug hulata nga mahuman ang pag-download sa 10 ka Story videos, dayon sulayi pag-usab.</p>}
      </div>
      <div className="client-story-video-complete">
        <p>Human nimo matan-aw ang video, i-tap ang button sa ubos aron makompleto ang Story activity.</p>
        <button type="button" className="pri" onClick={()=>finish(5)}>Finish Story / Complete ▶</button>
      </div>
    </>}
    {phase===3 && (lesson.simulation?.length > 0) && <>
      {sectionHeading('🧪',lesson.simulation[0]?.replace(/^Mission:\s*/i,'')||'Simulation','Follow the client-provided simulation steps in order.')}
      <div className="client-sim-stage"><div className="client-sim-plant" aria-hidden="true">🌱</div><div className="client-sim-count">STEP {Math.min(step+1,taskList.length-1)} / {Math.max(1,taskList.length-1)}</div><h3>{taskList[Math.min(step+1,taskList.length-1)]}</h3><p>Try the action, then mark it complete to continue the simulation.</p>
      {step<taskList.length-1?<button className="pri" onClick={()=>setStep(s=>s+1)}>I completed this step →</button>:<button className="pri" onClick={()=>finish(10)}>Finish Simulation ✓</button>}</div>
    </>}
    {phase===4 && (lesson.quiz?.length > 0) && <>
      {sectionHeading('📝','Knowledge Check','Choose the best answer for each question. You can move between questions before submitting.')}
      <div className="quiz-shell">
        <div className="quiz-progress-head">
          <span className="client-quiz-meta">{checked ? 'Quiz results' : `Question ${quizIndex+1} of ${quiz.length}`}</span>
          <strong>{Object.keys(quizAnswers).length} / {quiz.length} answered</strong>
        </div>
        <div className="client-progress quiz-progress"><i style={{width:`${(Object.keys(quizAnswers).length/quiz.length)*100}%`}}/></div>
        {!checked ? <>
          <article className="quiz-question-card">
            <div className="quiz-question-number">QUESTION {quizIndex+1}</div>
            <h3>{currentQuiz.q}</h3>
            <div className="quiz-options">
              {currentQuiz.choices.map((choice,j)=><label key={j} className={`quiz-option ${quizAnswers[quizIndex]===j?'selected':''}`}>
                <input type="radio" name={`quiz-${lessonNumber}-${quizIndex}`} value={j}
                  checked={quizAnswers[quizIndex]===j}
                  onChange={()=>setQuizAnswers(a=>({...a,[quizIndex]:j}))}/>
                <span className="quiz-option-letter">{String.fromCharCode(65+j)}</span>
                <span className="quiz-option-text">{choice}</span>
              </label>)}
            </div>
          </article>
          <div className="quiz-navigation">
            <button type="button" className="sec" onClick={()=>setQuizIndex(i=>Math.max(0,i-1))} disabled={quizIndex===0}>← Previous</button>
            {quizIndex<quiz.length-1
              ? <button type="button" className="pri" onClick={()=>setQuizIndex(i=>Math.min(quiz.length-1,i+1))} disabled={quizAnswers[quizIndex]===undefined}>Next question →</button>
              : <button type="button" className="pri" onClick={()=>setChecked(true)} disabled={!quizDone}>Submit quiz</button>}
          </div>
          {!quizDone&&<p className="quiz-helper">Select an answer to continue. Your answers are kept if you go back to a previous question.</p>}
        </> : <>
          <div className="client-quiz-result quiz-final-result">
            <p className="client-kicker">QUIZ COMPLETED</p>
            <h2>{correctCount} / {quiz.length} correct</h2>
            <p className="quiz-score-line">{quizScore.toFixed(1)} / 15 points</p>
            <p>Review the correct answers below before submitting your lesson score.</p>
          </div>
          <div className="quiz-review-list">
            {quiz.map((q,i)=><article className="quiz-review-card" key={i}>
              <p className="quiz-review-label">QUESTION {i+1}</p>
              <h3>{q.q}</h3>
              <p className={quizAnswers[i]===q.answer?'quiz-review-correct':'quiz-review-wrong'}>
                {quizAnswers[i]===q.answer?'✓ Your answer is correct':'✕ Your answer: '+q.choices[quizAnswers[i]]}
              </p>
              {quizAnswers[i]!==q.answer&&<p className="quiz-correct-answer">Correct answer: <strong>{String.fromCharCode(65+q.answer)}. {q.choices[q.answer]}</strong></p>}
            </article>)}
          </div>
          <button className="pri quiz-submit-score" onClick={()=>finish(quizScore,0)}>Submit lesson score →</button>
        </>}
      </div>
    </>}
  </section>;
}
