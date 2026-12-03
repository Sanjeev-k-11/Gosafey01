import React from 'react'
import assets from '../assets/assets'

const Home = () => {
  return (
    <div className='bg-green-500 font-bold h-54 flex  justify-center text-bold '>
      <img src={assets.ic1} alt='image' className='mb-2'/>
      <p className='text-bold text-red-500 mt-9 m-5'>Sanjeev Kumar Yadav</p>
    </div>
  )
}

export default Home
