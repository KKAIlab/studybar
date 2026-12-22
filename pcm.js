class Capture extends AudioWorkletProcessor {
 constructor(){super();this.chunk=new Float32Array(2048);this.n=0;}
 process(input){const s=input[0]?.[0];if(s){for(let v of s){this.chunk[this.n++]=v;if(this.n===this.chunk.length){this.port.postMessage(this.chunk);this.n=0;}}}return true;}
}
registerProcessor('studybar-capture',Capture);
