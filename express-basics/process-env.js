// Day 2: what the running Node process can see.
//   NODE_ENV=production GREETING=hello node process-env.js one two
console.log('node version:', process.version, 'on', process.platform);
console.log('arguments   :', process.argv.slice(2));
console.log('working dir :', process.cwd().split(/[\\/]/).slice(-2).join('/'));
console.log('pid         :', typeof process.pid);
console.log('NODE_ENV    :', process.env.NODE_ENV ?? '(not set)');
console.log('GREETING    :', process.env.GREETING ?? '(not set)');

// every env value is a string, or undefined when missing
process.env.PORT = 3000;
console.log('PORT type   :', typeof process.env.PORT, JSON.stringify(process.env.PORT));
console.log("'false' is  :", Boolean('false'), "<- truthy! compare with === 'true' instead");

process.on('exit', (code) => console.log('exiting with code', code));
process.exitCode = 0;
