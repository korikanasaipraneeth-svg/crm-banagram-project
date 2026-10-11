const fs=require('fs'); const lines=fs.readFileSync('src/customer/customerRoutes.ts','utf8').split('\n'); [135, 136, 691, 702, 739, 756, 766, 776].forEach(l => console.log(l + ': ' + lines[l-1]));
