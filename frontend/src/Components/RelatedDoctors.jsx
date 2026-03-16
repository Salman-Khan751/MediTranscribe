import React, { useEffect, useState, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import { AppContext } from '../context/AppContext';

const RelatedDoctors = ({ docId, speciality }) => {
    const { doctors } = useContext(AppContext);
    const [relDoc, setRelDoc] = useState([]);
    const navigate = useNavigate();

    useEffect(() => {
        if (doctors.length > 0 && speciality) {
            const docData = doctors.filter(
                (doc) =>
                    String(doc.speciality) === String(speciality) &&
                    doc._id !== docId
            );
            setRelDoc(docData);
        }
    }, [doctors, speciality, docId]);

    return (
        <div 
        className="flex flex-col items-center 
        gap-4 my-16 text-gray-900 md:mx-10">
            <h1 
            className="text-3xl font-medium">Related Doctors</h1>
            <p 
            className="sm:w-1/2 text-center text-sm">
                Simply browse through our extensive list of trusted doctors.
            </p>

            <div 
            className="w-full grid grid-cols-auto 
            gap-4 pt-5 gap-y-6 px-3 sm:px-0">
                {relDoc.length > 0 ? (
                    relDoc.slice(0, 5).map((item) => (
                        <div
                            key={item._id}
                            onClick={() => {
                                navigate(`/appointment/${item._id}`);
                                window.scrollTo(0, 0);
                            }}
                            className="border border-blue-200 rounded-xl 
                            overflow-hidden cursor-pointer hover:-translate-y-2 
                            transition-all duration-500"
                        >
                            <img
                                className="bg-blue-50 w-full"
                                src={item.image}
                                alt={String(item.name)}
                            />
                            <div 
                            className="p-4">
                                <div 
                                className="flex items-center gap-2 
                                text-sm text-green-500">
                                    <span 
                                    className="w-2 h-2 bg-green-500 
                                    rounded-full"></span>
                                    <p>Available</p>
                                </div>
                                <p 
                                className="text-gray-900 text-lg font-medium">
                                    {String(item.name)}
                                </p>
                                <p 
                                className="text-gray-900 text-sm">
                                    {String(item.speciality)}
                                </p>
                            </div>
                        </div>
                    ))
                ) : (
                    <p 
                    className="text-gray-500 text-sm col-span-full">
                        No related doctors found.
                    </p>
                )}
            </div>

            <button
                onClick={() => {
                    navigate('/doctors');
                    window.scrollTo(0, 0);
                }}
                className="bg-blue-50 text-gray-600 px-12 
                py-3 rounded-full mt-10"
            >
                More
            </button>
        </div>
    );
};

export default RelatedDoctors;
