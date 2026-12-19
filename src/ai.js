'use strict';
// Lexicon-based sentiment + rule-based priority/category. No external AI API.
const POS = ['thank','thanks','great','excellent','happy','love','perfect','resolved','helpful','awesome','good','pleased'];
const NEG = ['angry','frustrated','terrible','awful','broken','fail','failed','failure','error','down','outage','urgent','critical','unacceptable','worst','hate','cannot','unable','crash','bug','slow','refund'];
const URGENT = ['outage','down','critical','urgent','emergency','cannot login','payment failed','data loss','security breach','all users','production'];
const CATEGORIES = {
  billing: ['invoice','billing','payment','refund','charge','price','subscription'],
  account: ['login','password','account','sign in','locked','access'],
  technical: ['error','bug','crash','down','outage','slow','broken','fail'],
  feature: ['feature','request','add','would like','suggestion','enhancement'],
};
function analyzeSentiment(text=''){
  const words = String(text).toLowerCase().match(/[a-z']+/g)||[];
  let score=0; const hits=[];
  for(const w of words){ if(POS.includes(w)){score++;hits.push(w);} if(NEG.includes(w)){score--;hits.push(w);} }
  const label = score>0?'positive':score<0?'negative':'neutral';
  return {label, score, hits};
}
function predictPriority(text='', sentiment=analyzeSentiment(text)){
  const t=String(text).toLowerCase(); let score=0; const reasons=[];
  for(const k of URGENT) if(t.includes(k)){score+=3;reasons.push(`urgent keyword: ${k}`);}
  if(sentiment.label==='negative'){score+=Math.min(3,Math.abs(sentiment.score));reasons.push('negative sentiment');}
  if(t.includes('!')){score+=1;reasons.push('exclamation');}
  const priority = score>=6?'critical':score>=3?'high':score>=1?'medium':'low';
  return {priority, score, reasons};
}
function classifyCategory(text=''){
  const t=String(text).toLowerCase(); let best='general',bestScore=0;
  for(const [cat,keys] of Object.entries(CATEGORIES)){
    const s=keys.filter(k=>t.includes(k)).length;
    if(s>bestScore){bestScore=s;best=cat;}
  }
  return best;
}
function classifyTicket(title='',description=''){
  const text=`${title} ${description}`;
  const sentiment=analyzeSentiment(text);
  const {priority,score,reasons}=predictPriority(text,sentiment);
  return {sentiment:sentiment.label,sentimentScore:sentiment.score,priority,priorityScore:score,priorityReasons:reasons,category:classifyCategory(text)};
}
module.exports={analyzeSentiment,predictPriority,classifyCategory,classifyTicket};
