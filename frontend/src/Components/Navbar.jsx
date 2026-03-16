import React, { useState, useContext } from 'react';
import { assets } from '../assets/assets';
import { AppContext } from '../context/AppContext';
import { NavLink, useNavigate } from 'react-router-dom';

const Navbar = () => {
    const navigate = useNavigate();
    const [showMenu, setShowMenu] = useState(false);
    // const [token, setToken] = useState(true);
    const { aToken,setaToken } = useContext(AppContext);

    return (
        <div
            className="flex items-center justify-between 
        text-sm py-4 mb-5 
        border-b border-gray-300 px-4 
        md:px-8 bg-white">
            {/* Logo */}
            <img
                className="w-40 sm:w-44 cursor-pointer"
                src={assets.logo}
                alt="Logo"
                onClick={() => navigate('/')}
            />

            {/* Navigation Links (Desktop) */}

            <ul
                className="hidden md:flex items-center 
            gap-6 font-medium">

                {
                    ['/', '/doctors', '/about', '/contact'].map((path, idx) => {
                        const names = ['Home', 'All Doctors', 'About', 'Contact'];
                        return (
                            <NavLink
                                key={path}
                                to={path}
                                className="relative group">
                                <li
                                    className="py-1">{names[idx]}</li>
                                <span
                                    className="absolute left-0 bottom-0 
                            w-0 h-0.5 bg-primary 
                            transition-all group-hover:w-full"></span>
                            </NavLink>
                        );
                    })}
            </ul>

            {/* Right Side */}
            <div
                className="flex items-center gap-4">
                
                   <div>
                    <button onClick={() => navigate('/login')}
                        className="bg-primary text-white px-6 
                        py-2 rounded-full font-medium 
                        hidden md:block hover:opacity-90 transition">
                            Login
                    </button>
                   </div>
                
                    <button
                        onClick={() => navigate('/signup')}
                        className="bg-primary text-white px-6 
                        py-2 rounded-full font-medium 
                        hidden md:block hover:opacity-90 transition"
                    >
                        Signup
                    </button>

                {/* Mobile Menu Button */}
                <img
                    onClick={() => setShowMenu(true)}
                    className="w-6 md:hidden cursor-pointer"
                    src={assets.menu_icon}
                    alt="Menu"
                />
            </div>

            {/* Mobile Menu */}
            <div
                className={`${showMenu ? 'w-full' : 'w-0'} 
            fixed md:hidden top-0 
            right-0 h-full z-30 
            bg-white overflow-hidden transition-all duration-300`}>
                <div
                    className="flex items-center justify-between 
                px-5 py-6 border-b">
                    <img
                        className="w-32"
                        src={assets.logo} alt="Logo" />
                    <img
                        className="w-6 cursor-pointer"
                        onClick={() => setShowMenu(false)}
                        src={assets.cross_icon}
                        alt="Close"
                    />
                </div>

                <ul
                    className="flex flex-col items-start 
                gap-5 mt-6 px-6 
                text-lg font-medium">
                    {
                        ['/', '/doctors', '/about', '/contact'].map((path, idx) => {
                            const names = ['Home', 'All Doctors', 'About', 'Contact'];
                            return (
                                <NavLink
                                    key={path}
                                    onClick={() => setShowMenu(false)}
                                    to={path}
                                    className="w-full"
                                >
                                    <p
                                        className="px-3 py-2 rounded 
                                hover:bg-gray-100 transition">{names[idx]}</p>
                                </NavLink>
                            );
                        })}
                </ul>
            </div>
        </div>
    );
};

export default Navbar;
