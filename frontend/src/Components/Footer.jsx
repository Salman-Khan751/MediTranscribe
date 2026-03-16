import React from 'react'
import { assets } from '../assets/assets'

const Footer = () => {
    return (
        <div
            className='md:mx-10'>
            <div
                className='flex flex-col sm:grid 
            grid-cols-[3fr_1fr_1fr] gap-14 my-10 
            mt-40 text-sm'>
                {/* ---------Left section ---------------- */}
                <div>
                    <img
                        className='mb-5 w-50'
                        src={assets.logo} alt="" />
                    <p
                        className='w-full md:w-2/3 text-gray-600 
                    leading-6'>
                        MediTranscribe is an AI-powered system designed to transform doctor-patient
                        conversations into accurate, real-time medical transcripts. It ensures clarity,
                        reduces documentation burden, and supports healthcare providers by capturing vital
                        details with precision. With intelligent transcription and medical insight extraction,
                        MediTranscribe helps improve efficiency, accuracy, and patient care.</p>
                </div>

                {/* ---------center section ---------------- */}
                <div>
                    <p
                        className='text-xl font-medium mb-5'>COMPANY</p>
                    <ul
                        className='flex flex-col gap-2 
                    text-gray-600'>
                        <li>Home</li>
                        <li>About us</li>
                        <li>Contact us</li>
                        <li>Privacy Policy</li>
                    </ul>
                </div>
                {/* ---------Right section ---------------- */}
                <div>
                    <p
                        className='text-xl font-medium mb-5'>GET IN TOUCHÉ</p>
                    <ul
                        className='flex flex-col gap-2 
                    text-gray-600'>
                        <li>+921234667</li>
                        <li>Sk@gmail.com</li>
                    </ul>
                </div>
            </div>
            <div>
                <hr />
                <p
                    className='text-sm text-center py-5'>Copyright 2025@ Medi-All Right Reserved.</p>
            </div>

        </div>
    )
}

export default Footer