// Mean-reversion bot v1: buy sharp dips, sell the bounce. Paper money only.
import{createInterface}from'node:readline';
const series=new Map<string,number[]>();
let seqNo=0;
const lines=createInterface({input:process.stdin});
lines.on('line',text=>{
  let data:any;try{data=JSON.parse(text);}catch{return;}
  if(data.type!=='batch')return;
  const out:any[]=[];
  const owned=new Map((data.account?.positions||[]).map((p:any)=>[p.symbol,p]));
  const cash=BigInt(data.account?.cash_quote_units||'0');
  for(const bar of data.bars||[]){
    const price=Number(bar.c);
    const arr=series.get(bar.symbol)||[];arr.push(price);if(arr.length>30)arr.shift();series.set(bar.symbol,arr);
    if(arr.length<12)continue;
    const avg=arr.reduce((a,b)=>a+b,0)/arr.length;
    const dev=price/avg-1;
    if(dev<-0.06&&!owned.has(bar.symbol)&&cash>4000000n&&out.length<5){
      out.push({side:'buy',client_id:'b'+(++seqNo),symbol:bar.symbol,notional_quote_units:String(cash/5n),max_slippage_bps:300});
    }else if(dev>0.04&&owned.has(bar.symbol)){
      out.push({side:'sell',client_id:'s'+(++seqNo),symbol:bar.symbol,qty:String(owned.get(bar.symbol).qty),max_slippage_bps:300});
    }
  }
  process.stdout.write(JSON.stringify({type:'reply',seq:data.seq,orders:out})+'\n');
});
