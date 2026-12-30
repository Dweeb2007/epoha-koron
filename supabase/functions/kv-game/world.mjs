// Per-run server rules. No client-provided state, clock, carrier, name or progress.
const copy = x => x == null ? null : structuredClone(x);
const fail = code => ({ok:false,code,events:[]});
const success = () => ({ok:true,events:[]});
const active = r => r && !r.closedAt && r.engine !== 'port';
const meIn = (r,uid) => r?.members.find(m=>m.id===uid);
const shortName = name => String(name || 'Капитан').slice(0,20);
const remaining = (ms,now) => ms == null ? null : Math.max(0,ms-now);
function code() {
  const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  return [...crypto.getRandomValues(new Uint8Array(6))].map(v=>alphabet[v%32]).join('');
}
function tick(r, now) {
  if (!r || r.closedAt || r.engine !== 'carried') return;
  if (r.homeAt != null && now>=r.homeAt) {
    r.deliveredAt=r.homeAt; r.deliveredBy=r.carrier; r.deliveredName=r.carrierName;
    r.engine='port'; r.carrier=null; r.carrierName=null; r.homeAt=null; r.holdUntil=null;
  } else if (r.homeAt==null && r.holdUntil!=null && now>r.holdUntil) {
    r.engine='tethered'; r.carrier=null; r.carrierName=null; r.holdUntil=null;
  }
}
function view(r, now, uid) {
  if (!r) return null;
  return {id:r.id, owner:r.owner, owner_name:r.ownerName, owner_school:r.ownerSchool,
    code:r.owner===uid?r.code:null,code_ms:remaining(r.codeUntil,now),open:r.open,
    engine:r.engine,station:r.station,aboard:r.aboard,carrier:r.carrier,carrier_name:r.carrierName,
    home_ms:remaining(r.homeAt,now),delivered_by:r.deliveredBy,delivered_name:r.deliveredName,
    closed:!!r.closedAt,members:r.members.map(m=>({id:m.id,name:m.name,school:m.school,eta_ms:remaining(m.arriveAt,now)}))};
}
export function publicSky(head,uid) {
  const t=head.now, own=copy(head.own?.data), assist=copy(head.assist?.data);
  tick(own,t); tick(assist,t);
  const visibleAssist=assist && (!assist.closedAt || t-assist.closedAt<120000) &&
      (assist.engine!=='port' || t-assist.deliveredAt<180000);
  return {ok:true,me:uid,now:t,run:view(own,t,uid),assist:visibleAssist?view(assist,t,uid):null,
      sky:head.sky||[],calls:head.calls||[],online:head.online||0,assists:head.assists||0};
}
export function worldStep({rules,state,head,req,uid,now}) {
  let row=head.own || head.assist || null;
  if (req.op==='world' && req.type==='party.join' && !active(head.own?.data) && !active(head.assist?.data)) row=head.target;
  // Closed assists are only for showing the final outcome, never for new actions.
  let run=copy(row?.data), original=copy(row?.data), membership=null, result=success(), events=[];
  const owner=()=>run?.owner===uid;
  tick(run,now);
  if (owner() && !run.closedAt) {
    const sr=state.run;
    if (run.engine==='carried' && run.carrier!==uid && sr.engine==='tethered') {
      events.push(...rules.cmd(state,{type:'run.assist',args:{by:run.carrier,name:run.carrierName}},now).events);
    } else if (run.engine==='tethered' && sr.engine==='carried' && sr.carrier!==uid) {
      events.push(...rules.cmd(state,{type:'run.assist.back',args:{}},now).events);
    } else if (run.engine==='port' && run.deliveredBy!==uid &&
        (sr.engine==='tethered'||(sr.engine==='carried'&&sr.carrier!==uid))) {
      events.push(...rules.cmd(state,{type:'run.delivered',args:{name:run.deliveredName}},now).events);
    }
  }
  // Always advance using the DB clock, even if the requested operation is rejected.
  events.push(...rules.advance(state,now));
  if (req.op==='command') {
    // Each boarding step reflects the selected school; script cannot claim all seats at once.
    if (req.type==='run.board' && req.args.n>(state.school==='green'?2:1)) result=fail('BAD_STATE');
    else if (req.type==='run.board' && state.boardAt!=null && now-state.boardAt<500) result=fail('QUEUE_BUSY');
    else {
      const before=copy(state);
      result=rules.cmd(state,{type:req.type,args:req.args},now);
      if (!result.ok) { for(const k of Object.keys(state)) delete state[k]; Object.assign(state,before); }
      else if(req.type==='run.board') state.boardAt=now;
    }
  } else if (req.op==='world') {
    const a=req.args;
    if (req.type==='party.create') {
      if (active(run)&&!owner()) result=fail('QUEUE_BUSY');
      else if (!state.fl.bram || !['aboard','tethered'].includes(state.run.engine)) result=fail('BAD_STATE');
      else if (active(run)&&owner()) { run.codeUntil=now+600000;run.open=a.open; }
      else {
        run={id:crypto.randomUUID(),owner:uid,ownerName:state.name,ownerSchool:state.school,
          code:code(),codeUntil:now+600000,open:a.open,engine:state.run.engine,
          station:state.run.aboard<6&&state.run.rescued<6,aboard:Math.max(state.run.aboard,state.run.rescued),
          carrier:null,carrierName:null,holdUntil:null,homeAt:null,deliveredAt:null,
          deliveredBy:null,deliveredName:null,closedAt:null,members:[]};
        row={id:run.id,revision:0};original=null;
      }
    } else if(req.type==='party.join') {
      if(active(head.own?.data) || (active(head.assist?.data)&&head.assist.id!==head.target?.id)) result=fail('QUEUE_BUSY');
      else if(!run||run.closedAt||run.engine==='port'||owner()) result=fail('WINDOW_CLOSED');
      else if(!meIn(run,uid)&&run.members.length>=12) result=fail('CARGO_FULL');
      else {
        if(!meIn(run,uid))run.members.push({id:uid,name:state.name,school:state.school,arriveAt:now+20000});
        membership='join';
      }
    } else if(req.type==='run.close') {
      if(!owner()) result=fail('NO_ACCESS');
      else if(run.engine==='carried'&&run.carrier!==uid&&run.homeAt!=null) result=fail('QUEUE_BUSY');
      else {
        if(run.engine==='carried'&&run.carrier!==uid) {
          run.engine='tethered';run.carrier=null;run.carrierName=null;run.holdUntil=null;
          events.push(...rules.cmd(state,{type:'run.assist.back',args:{}},now).events);
        }
        run.closedAt=now;
      }
    } else if(!run||run.id!==a.run||owner()||!meIn(run,uid)) result=fail('NO_ACCESS');
    else if(req.type==='party.leave') {
      if(run.engine==='carried'&&run.carrier===uid&&run.homeAt==null){
        run.engine='tethered';run.carrier=null;run.carrierName=null;run.holdUntil=null;
      }
      run.members=run.members.filter(m=>m.id!==uid);membership='leave';
    } else if(run.closedAt||run.engine==='port') result=fail('WINDOW_CLOSED');
    else if(req.type==='run.pickup') {
      if(run.engine==='carried'&&run.carrier===uid) { /* idempotent */ }
      else if(run.engine!=='tethered'||now<meIn(run,uid).arriveAt) result=fail('BAD_STATE');
      else {run.engine='carried';run.carrier=uid;run.carrierName=shortName(state.name);run.holdUntil=now+30000;}
    } else if(req.type==='trip.return') {
      if(run.engine!=='carried'||run.carrier!==uid) result=fail('BAD_STATE');
      else if(run.homeAt==null) {run.homeAt=now+20000;run.holdUntil=null;}
    }
  }
  if (run && owner() && !run.closedAt) {
    // Owner data is derived from the result of shared rules, never from the client.
    const sr=state.run;
    run.aboard=Math.max(run.aboard,sr.aboard,sr.rescued);run.station=run.aboard<6;
    if(run.engine==='aboard'&&sr.engine==='tethered')run.engine='tethered';
    if(run.engine==='tethered'&&sr.engine==='carried'&&sr.carrier===uid) {
      run.engine='carried';run.carrier=uid;run.carrierName=state.name;run.holdUntil=null;
    }
    if(run.engine==='carried'&&run.carrier===uid&&state.ship.trip?.route.at(-1)==='H')run.homeAt=state.ship.trip.t.at(-1);
    if(['port','installed'].includes(sr.engine)) {
      if(run.engine!=='port') {run.engine='port';run.deliveredBy=uid;run.deliveredName=state.name;run.deliveredAt=now;}
      run.carrier=null;run.carrierName=null;run.homeAt=null;run.holdUntil=null;run.closedAt=now;
    }
  }
  if (run && !owner() && !run.closedAt && meIn(run,uid) && run.carrier===uid && run.homeAt==null) run.holdUntil=now+30000;
  // tick on any participant so a disconnected carrier completes delivery on schedule.
  const env=row&&run?{id:run.id,revision:row.revision,data:run,write:JSON.stringify(original)!==JSON.stringify(run)}:null;
  return {state,result:{...result,events:events.concat(result.events||[]),run:req.op==='world'&&run?view(run,now,uid):undefined},run:env,membership};
}
