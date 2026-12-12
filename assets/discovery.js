/* Private, client-side discovery and session checklist. No tracking or storage. */
document.querySelectorAll('[data-workout]').forEach(group=>{
  const checks=[...group.querySelectorAll('input[type=checkbox]')];
  const update=()=>{group.querySelector('output').textContent=checks.filter(x=>x.checked).length+' of '+checks.length+' complete';};
  group.addEventListener('change',update);
  group.querySelector('.ff-reset').addEventListener('click',()=>{checks.forEach(x=>x.checked=false);update();});
});
const finder=document.getElementById('ff-finder');
if(finder)finder.addEventListener('submit',event=>{
  event.preventDefault();
  const space=finder.elements.space.value,budget=finder.elements.budget.value;
  const links={
    small:['/guides/small-space-home-gym','Small-space home gym ideas'],
    garage:['/garage-gym','Garage gym planning'],
    flex:['/guides/home-workout-storage','Flexible workout storage']
  };
  const budgetLink=budget==='plan'?['/assets/downloads/home-gym-buying-checklist.pdf','Free buying checklist']:['/guides/home-gym-on-a-budget',budget==='starter'?'Plan your first $100 home gym':'Plan a $300 upgrade'];
  const result=document.getElementById('ff-result');
  result.replaceChildren();
  const title=document.createElement('strong');title.textContent='Your recommended starting points';result.append(title);
  [links[space],budgetLink].forEach(([href,text])=>{const a=document.createElement('a');a.href=href;a.textContent=text+' →';result.append(a);});
});
