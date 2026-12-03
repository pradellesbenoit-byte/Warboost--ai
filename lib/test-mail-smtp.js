// Deliberately restricted SMTP submission: OVH, STARTTLS required, one capture
// recipient, no plaintext AUTH, no logs, no retries, no provider receipt claim.
import net from "node:net";
import tls from "node:tls";
import {EventEmitter} from "node:events";
export async function submitOvh(message,config,{connect=()=>net.connect({host:"smtp.mail.ovh.net",port:587}),
  upgrade=socket=>tls.connect({socket,servername:"smtp.mail.ovh.net",minVersion:"TLSv1.2",rejectUnauthorized:true}),
  timeout=12000}={}){
  let socket,reader,timer,dataStarted=false;
  function attach(s){
    const events=new EventEmitter();let buffer="",lines=[],queue=[],error=null;
    events.on("error",()=>{});
    const onData=chunk=>{
      buffer+=chunk.toString("utf8");
      if(buffer.length>32768)return events.emit("error",Error("SMTP_PROTOCOL"));
      let i;while((i=buffer.indexOf("\r\n"))>=0){
        const line=buffer.slice(0,i);buffer=buffer.slice(i+2);
        if(!/^\d{3}[- ]/.test(line))return events.emit("error",Error("SMTP_PROTOCOL"));
        lines.push(line);
        if(line[3]===" "){queue.push({code:Number(line.slice(0,3)),lines});lines=[];events.emit("reply")}
      }
    };
    const onError=()=>{error=Error("SMTP_NETWORK");events.emit("error",error)};
    s.on("data",onData);s.on("error",onError);s.on("close",onError);
    return {dispose(){s.off("data",onData);s.off("error",onError);s.off("close",onError)},
      next(){if(queue.length)return Promise.resolve(queue.shift());if(error)return Promise.reject(error);
        return new Promise((resolve,reject)=>{
          const clean=()=>{events.off("reply",ok);events.off("error",bad)};
          const ok=()=>{clean();resolve(queue.shift())};const bad=e=>{clean();reject(e)};
          events.once("reply",ok);events.once("error",bad);
        })}};
  }
  try{
    socket=connect();reader=attach(socket);
    timer=setTimeout(()=>socket.destroy(Error("SMTP_TIMEOUT")),timeout);
    const expect=async(codes)=>{const r=await reader.next();
      if(!codes.includes(r.code)){const e=Error("SMTP_REJECTED");e.definite=r.code>=400&&r.code<=599;throw e}
      return r;
    };
    const command=async(line,codes)=>{socket.write(line+"\r\n");return expect(codes)};
    await expect([220]);
    let hello=await command("EHLO checkout-test.warboost.fr",[250]);
    if(!hello.lines.some(x=>/^250[- ]STARTTLS(?: |$)/i.test(x)))throw Error("SMTP_TLS_REQUIRED");
    await command("STARTTLS",[220]);reader.dispose();
    socket=upgrade(socket);reader=attach(socket);
    await new Promise((resolve,reject)=>{socket.once("secureConnect",resolve);socket.once("error",reject)});
    if(socket.authorized!==true)throw Error("SMTP_TLS_REQUIRED");
    hello=await command("EHLO checkout-test.warboost.fr",[250]);
    if(!hello.lines.some(x=>/^250[- ]AUTH .*PLAIN(?: |$)/i.test(x)))throw Error("SMTP_AUTH_REQUIRED");
    await command("AUTH PLAIN "+Buffer.from(`\0${config.user}\0${config.password}`).toString("base64"),[235]);
    await command(`MAIL FROM:<${config.from}>`,[250]);
    await command(`RCPT TO:<${config.to}>`,[250]);
    await command("DATA",[354]);
    // From this point a disconnect, timeout or process death may hide acceptance.
    // The persistent reservation precedes this entire function.
    dataStarted=true;
    socket.write(message.replace(/(^|\r\n)\./g,"$1..")+"\r\n.\r\n");
    await expect([250]);
    return {state:"accepted",received:false};
  }catch(e){
    return {state:!dataStarted||e.definite===true?"failed_certain":"indeterminate",received:false};
  }finally{clearTimeout(timer);reader?.dispose();socket?.on("error",()=>{});socket?.destroy()}
}
