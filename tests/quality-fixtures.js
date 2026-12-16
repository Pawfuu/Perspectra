import { bilinearSample } from "../Perspecta/js/image-processing.js";

// Deterministic degradations for both the browser benchmark and the Node tests.
function grayscale(width, height, sample) {
  const data = new Uint8ClampedArray(width*height*4);
  for (let y=0; y<height; y++) for (let x=0; x<width; x++) {
    const i = y*width+x, k = 4*i;
    data[k] = data[k+1] = data[k+2] = sample(x,y,i);
    data[k+3] = 255;
  }
  return { data, width, height };
}

function filter(input, width, height, kernel, horizontal) {
  const out = new Float32Array(input.length);
  const radius = (kernel.length-1)/2, stride = horizontal ? 1 : width;
  const total = kernel.reduce((a,b) => a+b);
  for (let y=0; y<height; y++) for (let x=0; x<width; x++) {
    const p = horizontal ? x : y, end = (horizontal ? width : height) - 1;
    const i = y*width+x;
    let sum = 0;
    for (let j=-radius; j<=radius; j++) {
      const offset = Math.min(end-p,Math.max(-p,j));
      sum += input[i+stride*offset] * kernel[j+radius];
    }
    out[i] = sum / total;
  }
  return out;
}

/** Apply one change at a time to the same rectified luminance plane. */
export function* variants(page) {
  const { data, width, height } = page;
  const lum = Float32Array.from({length:width*height}, (_,i) =>
    Math.round(.299*data[i*4] + .587*data[i*4+1] + .114*data[i*4+2]));
  const make = fn => grayscale(width,height,(x,y,i) => fn(lum[i],x,y,i));
  yield ["original",page];
  const gaussian = Array.from({length:13},(_,i) => Math.exp(-((i-6)**2)/8));
  const blur = filter(filter(lum,width,height,gaussian,true),width,height,gaussian,false);
  yield ["gaussian",make((v,x,y,i) => blur[i])];
  const motion = filter(lum,width,height,Array(15).fill(1),true);
  yield ["motion",make((v,x,y,i) => motion[i])];
  let seed = 12345;
  const random = () => ((seed = (Math.imul(seed,1664525)+1013904223)>>>0)+.5)/2**32;
  yield ["noise",make(v => v + 14*Math.sqrt(-2*Math.log(random()))*Math.cos(2*Math.PI*random()))];
  yield ["dim",make(v => .35*v)];
  yield ["bright",make(v => v+145)];
  yield ["faint",make(v => 170 + .24*(v-170))];
  yield ["shadow",make((v,x) => v*Math.min(1,.28+x/width))];
  const low = grayscale(Math.floor(width/3),Math.floor(height/3),(x,y) => {
    let sum = 0;
    for (let j=0; j<3; j++) for (let i=0; i<3; i++) sum += lum[(3*y+j)*width+3*x+i];
    return sum/9;
  });
  yield ["reduced",low];
  const pixel = new Uint8ClampedArray(4);
  const enlarged = grayscale(width,height,(x,y) => {
    bilinearSample(low,Math.min(low.width-1,x/3),Math.min(low.height-1,y/3),pixel,0);
    return pixel[0];
  });
  yield ["enlarged",enlarged,{source:low,working:low}];
}

/** Rows of mixed-length strokes for fast, font-independent Node checks. */
export function strokes() {
  return grayscale(720,960,(x,y) => {
    const col = x%17, row = y%34;
    const ink = x>50 && x<660 && y>55 && y<900 && x%109<94 &&
      row<19 && (col<3 || (col<13 && (row<3 || row>15 || row===9)));
    return ink ? 35 : 214;
  });
}
