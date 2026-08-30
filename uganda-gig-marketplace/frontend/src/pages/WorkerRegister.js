import React, { useState } from 'react';
import { useFormik } from 'formik';
import * as Yup from 'yup';
import { authAPI } from '../services/api';
import { useNavigate, Link } from 'react-router-dom';

const WorkerRegisterSchema = Yup.object().shape({
  phone_number: Yup.string()
    .matches(/^\+256\d{9}$/, 'Phone must be +256XXXXXXXXX')
    .required('Phone number is required'),
  full_name: Yup.string().required('Full name is required'),
  national_id_number: Yup.string()
    .matches(/^[A-Z]{2}\d{10}$/, 'Invalid NIN format'),
  skills: Yup.array().min(1, 'At least one skill required'),
  location: Yup.object({
    latitude: Yup.number().required(),
    longitude: Yup.number().required(),
    address: Yup.string().required(),
    district: Yup.string().required()
  }),
  hourly_rate: Yup.number().min(0).required(),
  mobile_money_number: Yup.string()
    .matches(/^\+256\d{9}$/, 'Invalid MM number')
    .required(),
  mobile_money_provider: Yup.string()
    .oneOf(['MTN', 'AIRTEL', 'AFRICELL'])
    .required()
});

function WorkerRegister() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [otpSent, setOtpSent] = useState(false);

  const formik = useFormik({
    initialValues: {
      phone_number: '',
      full_name: '',
      national_id_number: '',
      date_of_birth: '',
      gender: 'male',
      skills: [],
      location: {
        latitude: 0.3476,
        longitude: 32.5825,
        address: '',
        district: 'Kampala'
      },
      hourly_rate: 10000,
      currency: 'UGX',
      availability: 'full_time',
      portfolio_images: [],
      mobile_money_number: '',
      mobile_money_provider: 'MTN'
    },
    validationSchema: WorkerRegisterSchema,
    onSubmit: async (values) => {
      try {
        if (!otpSent) {
          // First step - send OTP
          await authAPI.registerWorker(values);
          setOtpSent(true);
          setStep(2);
        } else {
          // Second step - verify OTP
          await authAPI.verifyPhone({
            phone_number: values.phone_number,
            otp_code: values.otp_code
          });
          localStorage.setItem('access_token', response.data.data.access_token);
          navigate('/worker/dashboard');
        }
      } catch (error) {
        console.error('Registration error:', error);
      }
    }
  });

  return (
    <div className="min-h-screen bg-gray-100 flex items-center justify-center py-12 px-4">
      <div className="max-w-md w-full space-y-8 bg-white p-8 rounded-lg shadow">
        <div>
          <h2 className="text-center text-3xl font-extrabold text-gray-900">
            Register as Worker
          </h2>
          <p className="mt-2 text-center text-sm text-gray-600">
            Connect with clients in Uganda
          </p>
        </div>

        <form className="mt-8 space-y-6" onSubmit={formik.handleSubmit}>
          {step === 1 ? (
            <>
              <div>
                <label htmlFor="phone_number" className="block text-sm font-medium text-gray-700">
                  Phone Number
                </label>
                <input
                  id="phone_number"
                  type="tel"
                  placeholder="+256701234567"
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
                  {...formik.getFieldProps('phone_number')}
                />
                {formik.touched.phone_number && formik.errors.phone_number && (
                  <div className="text-red-500 text-sm">{formik.errors.phone_number}</div>
                )}
              </div>

              <div>
                <label htmlFor="full_name" className="block text-sm font-medium text-gray-700">
                  Full Name
                </label>
                <input
                  id="full_name"
                  type="text"
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm"
                  {...formik.getFieldProps('full_name')}
                />
              </div>

              <div>
                <label htmlFor="national_id_number" className="block text-sm font-medium text-gray-700">
                  National ID (NIN)
                </label>
                <input
                  id="national_id_number"
                  type="text"
                  placeholder="CF123456789012"
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm"
                  {...formik.getFieldProps('national_id_number')}
                />
              </div>

              <div>
                <label htmlFor="skills" className="block text-sm font-medium text-gray-700">
                  Skills (comma separated)
                </label>
                <input
                  id="skills"
                  type="text"
                  placeholder="plumbing, pipe_repair, water_heater"
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm"
                  onChange={(e) => formik.setFieldValue('skills', e.target.split(','))}
                />
              </div>

              <div>
                <label htmlFor="hourly_rate" className="block text-sm font-medium text-gray-700">
                  Hourly Rate (UGX)
                </label>
                <input
                  id="hourly_rate"
                  type="number"
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm"
                  {...formik.getFieldProps('hourly_rate')}
                />
              </div>

              <button
                type="submit"
                className="w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700"
              >
                Send OTP
              </button>
            </>
          ) : (
            <>
              <div>
                <label htmlFor="otp_code" className="block text-sm font-medium text-gray-700">
                  Enter OTP Code
                </label>
                <input
                  id="otp_code"
                  type="text"
                  maxLength="6"
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm text-center text-2xl tracking-widest"
                  {...formik.getFieldProps('otp_code')}
                />
              </div>

              <button
                type="submit"
                className="w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-green-600 hover:bg-green-700"
              >
                Verify & Complete Registration
              </button>
            </>
          )}
        </form>

        <div className="text-center">
          <Link to="/login" className="font-medium text-blue-600 hover:text-blue-500">
            Already have an account? Sign in
          </Link>
        </div>
      </div>
    </div>
  );
}

export default WorkerRegister;
