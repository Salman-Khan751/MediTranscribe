import { assets } from '../assets/assets'

const About = () => {
  return (
    <div>
      <div
        className='text-center text-2xl pt-10 
      text-gray-500'>
        <p>ABOUT
          <span
            className='text-gray-700 font-medium'>US</span></p>
      </div>
      <div
        className='my-10 flex flex-col 
      md:flex-row gap-12'>
        <img
          className='w-full md:max-w-[360px]'
          src={assets.about_image} alt="" />
        <div
          className='flex flex-col justify-center 
        gap-6 md:w-2/4 text-sm 
        text-gray-600 rounded-2xl  shadow-2xl'>
          <p
            className='ml-2 text-gray-600'>
            Welcome to MediTranscribe, your reliable partner in simplifying medical documentation
            and enhancing patient care. Our platform streamlines doctor–patient conversations into
            accurate, real-time transcriptions, making it easier to manage health records,
            prescriptions, and vital insights efficiently and securely.
          </p>
          <p
            className='ml-2 text-gray-600'>
            MediTranscribe is committed to excellence in healthcare technology. We continuously enhance
            our platform by integrating the latest advancements in AI and NLP to deliver accurate transcriptions
            and meaningful medical insights. Whether you are a healthcare provider documenting consultations or
            a patient managing your health records, MediTranscribe is here to support you every step of the way.
          </p>
          <b
            className='ml-2 text-gray-800 underline'>Our Vision</b>
          <p
            className='ml-2 text-gray-600'>
            Our vision at MediTranscribe is to create a seamless healthcare experience through intelligent
            medical transcription. We aim to bridge the gap between patients and healthcare providers by
            transforming conversations into actionable health records, ensuring you get the care you need,
            when you need it.
          </p>
        </div>
      </div>

      <div
        className='text-xl my-4 flex justify-center'>
        <p>WHY
          <span className='text-gray-700 font-semibold'> CHOOSE US</span></p>
      </div>

      <div
        className='flex flex-col justify-center 
      md:flex-row mb-20'>
        <div
          className='px-10 md:px-16 
        py-8 sm:py-16 flex 
        flex-col gap-5 text-[15px] 
        hover:bg-primary hover:text-white transition-all 
        duration-300 text-gray-600 cursor-pointer shadow-2xl
        '>
          <b>EFFICIENCY:</b>
          <p >Streamlined Appointment Scheduling <br />
            That Fits Into Your Busy Lifestyle.</p>
        </div>
        <div
          className='px-10 md:px-16 
        py-8 sm:py-16 flex 
        flex-col gap-5 text-[15px] 
        hover:bg-primary hover:text-white transition-all 
        duration-300 text-gray-600 cursor-pointer shadow-2xl'>
          <b>CONVENIENCE:</b>
          <p>Access TO A Network Of Trusted <br />
            Healthcare Professionals In Your Area-</p>
        </div>
        <div
          className='px-10 md:px-16 
        py-8 sm:py-16 flex 
        flex-col gap-5 text-[15px] 
        hover:bg-primary hover:text-white transition-all 
        duration-300 text-gray-600 cursor-pointer shadow-2xl '>
          <b>PERSONALIZATION:</b>
          <p>Tailored Recommendations And Reminders <br />
            To Help You Stay On Top Of Your Health.</p>
        </div>
      </div>

    </div>
  )
}

export default About