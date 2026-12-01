
import React from "react";
import { useNavigate } from "react-router-dom";

const Support = () => {
    const navigate = useNavigate();

    return (
        <div className="min-h-full bg-white">

            {/* HEADER */}
            <div className="border-b border-[#e1e6ed] bg-white px-5 py-4">
                <div className="flex items-center justify-between">

                    <div>
                        <h1 className="text-[17px] font-bold text-[#26344d]">
                            Support Center
                        </h1>

                        <p className="mt-1 text-[10px] text-[#8993a4]">
                            Get assistance with the MediStock Inventory
                            Management System.
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={() => navigate(-1)}
                        className="rounded-[5px] border border-[#d5dce6] bg-white px-4 py-2 text-[10px] font-semibold text-[#536176] transition hover:bg-[#f4f7fa]"
                    >
                        Back
                    </button>

                </div>
            </div>


            {/* CONTENT */}
            <div className="px-5 py-5">

                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">

                    {/* SYSTEM SUPPORT */}
                    <div className="rounded-[7px] border border-[#e0e5ec] bg-white p-4">

                        <h2 className="text-[12px] font-bold text-[#26344d]">
                            System Support
                        </h2>

                        <p className="mt-2 text-[11px] leading-[1.7] text-[#788396]">
                            For problems involving the MediStock system,
                            inventory records, transactions, medicines,
                            suppliers or other system functions, contact
                            the system administrator.
                        </p>

                        <div className="mt-4 rounded-[6px] bg-[#f8fafc] p-3">

                            <p className="text-[10px] font-semibold text-[#26344d]">
                                Email
                            </p>

                            <p className="mt-1 text-[10px] text-[#788396]">
                                support@medistock.co.za
                            </p>

                        </div>

                    </div>


                    {/* TECHNICAL SUPPORT */}
                    <div className="rounded-[7px] border border-[#e0e5ec] bg-white p-4">

                        <h2 className="text-[12px] font-bold text-[#26344d]">
                            Technical Support
                        </h2>

                        <p className="mt-2 text-[11px] leading-[1.7] text-[#788396]">
                            Technical issues involving system access,
                            application errors or other operational problems
                            should be reported to the system administrator.
                        </p>

                        <div className="mt-4 rounded-[6px] bg-[#f8fafc] p-3">

                            <p className="text-[10px] font-semibold text-[#26344d]">
                                Support Hours
                            </p>

                            <p className="mt-1 text-[10px] text-[#788396]">
                                Monday – Friday, 08:00 – 17:00
                            </p>

                        </div>

                    </div>


                    {/* ACCOUNT SUPPORT */}
                    <div className="rounded-[7px] border border-[#e0e5ec] bg-white p-4">

                        <h2 className="text-[12px] font-bold text-[#26344d]">
                            Account Support
                        </h2>

                        <p className="mt-2 text-[11px] leading-[1.7] text-[#788396]">
                            If you experience problems signing in or using
                            functions assigned to your role, contact the
                            system administrator.
                        </p>

                    </div>


                    {/* MEDISTOCK SUPPORT */}
                    <div className="rounded-[7px] border border-[#e0e5ec] bg-white p-4">

                        <h2 className="text-[12px] font-bold text-[#26344d]">
                            MediStock Support
                        </h2>

                        <p className="mt-2 text-[11px] leading-[1.7] text-[#788396]">
                            Please provide the relevant transaction,
                            medicine, order or account information when
                            reporting a problem so that the issue can be
                            investigated efficiently.
                        </p>

                    </div>

                </div>

            </div>

        </div>
    );
};

export default Support;

