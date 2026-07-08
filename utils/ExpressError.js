  class ExpressError extends Error {
  constructor(statuscode, message) {
      super();
    this.statuscode = statuscode;
  
    this.message = message;
  }
}


module.exports= ExpressError;


// app.put("/listing/:id", wrapAsync(async(req,res)=>{

// 1. wrapAsync async function ko fn me leta hai

// fn = async(req,res)=>{}

// 2. fn() execute hota hai

// 3. if condition fail hui

// if(!req.body.listing){

   // 4. new ExpressError()
   // custom error object banta hai

   // {
   //    statuscode:400,
   //    message:"Invalid listing data"
   // }

//    throw new ExpressError(
//       400,
//       "Invalid listing data"
//    );

// }

// 5. throw error
// function yahi ruk jata hai

// async function me throw
// direct crash nahi karta 😄

// internally almost:
//Promise.reject(error)

// 6. .catch(next)
// rejected Promise ko pakadta hai

// internally almost:
// .catch((err)=>{

//    next(err)

// })

// 7. next(error)
// Express ko bolta hai:
// normal middleware skip karo
// direct error middleware pe jao

// 8. Express error middleware chalta hai

// app.use((err,req,res,next)=>{})

// 9. err object receive hota hai

// {
//    statuscode:400,
//    message:"Invalid listing data"
// }

// 10. err se:
// statuscode
// message
// nikala jata hai

// 11. error page render 😄