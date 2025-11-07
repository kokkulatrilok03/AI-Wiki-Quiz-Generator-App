import google.generativeai as genai
genai.configure(api_key="AIzaSyACyfZpF4ibIUXz444339UanTc6HbwOFCk")
models=[m.name for m in genai.list_models() if getattr(m,"supported_generation_methods",None) and "generateContent" in m.supported_generation_methods]
print("\n".join(models))
