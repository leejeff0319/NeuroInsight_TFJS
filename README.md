# NeuroQ

Tools for noticing sooner. NeuroQ is a set of tools that run in your browser, made in the hope that fewer brain tumors go undetected. The first one sorts brain MRI scans into 15 classes.

## Mission Statement

Hello! We are twin brothers led by passion and curiosity for data science and machine learning. We are both deeply intrigued by the possibilities of AI and machine learning, and we thought that it would be a great idea to work on a project together. We came up with an idea to build a machine learning model that is interactive and also useful. After some thinking, we both decided that we should come up with ML models that can detect brain tumors in MRI scans as an effort to minimize misdiagnosis.

Brain tumor and its misdiagnosis is unfortunately an issue that has deeply affected our personal lives. Upon research, we discovered that one of the reasons why brain tumors are so dangerous is because of their generic symptoms and mysterious etiologies. These characteristics cause it to be difficult for patients and physicians to pinpoint and diagnose brain tumors until it has already progressed. In fact, it has been studied that physicians missed an opportunity to diagnose head and neck cancer on an earlier imaging exam in about 4% of cases.

With our effort at creating machine learning models to detect brain tumors at earlier stages, we hope to someday save the tears and heartache that misdiagnosis can bring to families. We believe that with the power of AI, we can make a significant impact in the field of medical diagnostics. Our model leverages advanced neural networks, particularly convolutional neural networks (CNNs), to analyze MRI scans and identify potential brain tumors with high accuracy.

The MRI Scan Classifier is the first of three models we have planned. A Symptom Checker and a CT Scan Classifier come next.

These models are for learning and reference only. They cannot diagnose or rule out a brain tumor. If you have concerns about your health or about a scan, talk to a doctor. Your images are never uploaded: all the analysis runs in your browser, on your own device.

## Table of Contents

[1. Goals](#goals)  
[2. Features](#features)   
[3. Development](#development)  
[4. MRI Scan Classifier](#mri)  
[4-1. Results](#results)  
[5. Symptom Checker](#symptoms)  
[6. CT Scan Classifier](#ct)  
[7. Data](#data)

## <div id="goals">1. Goals</span>
Our goal is to build tools that help people notice brain tumors sooner, with the hope that fewer of them go undetected. We started with our MRI Scan Classifier, which sorts brain MRI scans into 15 classes and is already live on our website. We have made it interactive, so anyone can try it with their own scan, and everything runs in the browser so your images never leave your device.

We are not stopping there! Next, we plan on building a Symptom Checker that estimates how likely a brain tumor is from a list of symptoms, and a CT Scan Classifier that reads CT scans the way our current model reads MRI scans.

Please keep in mind that these tools are only for reference and cannot diagnose a brain tumor.

It's still too early to tell, but our ultimate goal is to integrate our models into the healthcare system, where they can be used as a supplementary tool for radiologists and medical professionals. We dare to picture a future where our technology can assist in early detection, leading to timely treatment and improved outcomes for patients.

We are incredibly proud of what we have accomplished so far, but we know that this is just the beginning. There is still much work to be done, and we are committed to continuing our research and development in this field. Our dream is to contribute to the fight against brain tumors and make a lasting impact on the lives of those affected by this devastating condition.

We hope that our story inspires others to explore the possibilities of AI and machine learning in healthcare. Together, we can harness the power of technology to make the world a better place.
</span>

## <div id="features">2.Features</span>
### Function Overlay</span>
<img width="750" src="public/overlay_example_resized.PNG" alt="Example of the overlay">
There is an overlay that pops up when you hover over functions in the code section of the website! This saves a lot of space, and it was actually a lot of fun to implement using CSS and the React Syntax Highlighter!

### Prediction Board</span>
<img width="250" src="public/Prediction_tensorboard.PNG" alt="Prediction tensorboard">
After each analysis the top three predictions show up with confidence bars, and a bar graph of all 15 classes opens on demand. This is a tensorboard-like feature that lets the user visualize the model and it also adds to the interactivity!

### More in the scan tool</span>
- **Private by design:** the model runs entirely in your browser, and your images are never uploaded.
- **Kept on your device:** the model (about 54 MB) downloads once and is reused on later visits.
- **Cited descriptions:** each predicted tumor type comes with a short description and a link to its source.
- **Heatmap:** an optional overlay shows which parts of the scan influenced the prediction the most.
- **A high score is not a diagnosis:** when an uploaded scan scores high for a tumor class, a note suggests talking to a doctor and links to nearby hospitals on Google Maps.
</span>

## <div id="development">3. Development</span>

We chose to start with TensorFlow first because it's the machine learning library that we are both most familiar with. We decided to use transfer learning of pretrained models after consulting Dr. Roberto Bonelli (Lowy Medical) about it. It turned out to be a great choice because we saved a lot of time and resources while training our models using Google Colab and Kaggle.

</span>
## <div id="mri">4. MRI Scan Classifier</span>
The MRI Scan Classifier is built with TensorFlow and runs in the browser through TensorFlow.js.


### Why EfficientNet?
Initially, we were thinking about using the newly updated ResNet50, but ultimately decided to use the EfficientNet model because it was lighter weight and much faster while training. Since we were only starting with a prototype, we judged that it would be sufficent for now. You can check out our source code in the "Code" section! But here are the results to our model.

### Training Layers
ReLU, or the rectified linear unit function, is the best when it comes to computer vision through convolutional neural networks. Not only is it cheaper and faster to compute, it isn't affected by the vanishing gradient problem. Also since the images we are training on are grayscale images, relu function triumphs over sigmoid or tanh functions because it can show extremes, black vs. white, more clearly. Leaky ReLU and parametric ReLU functions might also be fun to experiment with as well. But in our scenario, ReLU looked the be the best option.

<img width="500" src="public/TensorFlowModel/model_saved/1/1_layers.PNG" alt="Model Layers">

Another factor we paid attention to was the filter/kernel sizes of our additional Conv2D layers. While Smaller filter sizes are better for distinguishing in between smaller features like circles and rectangles, larger filter sizes are better for distinguishing in between larger features such as whole objects in an image. In our case scenario, I realized that it may be more important to use smaller filter sizes while implementing some 5,5 filters to avoid overfitting to the training dataset. Dropout layers were also added to prevent overfitting. As a result, the model was able to avoid overfitting and trained up to 16 epochs, where it stopped because it was seeming minimal to no improvements.

<img width="250" src="public/TensorFlowModel/model_saved/1/1_epochs.PNG" alt="Prediction tensorboard"><img width="300" src="public/TensorFlowModel/model_saved/1/1_results.PNG" alt="Prediction tensorboard">
</span>

## <div id="results">4-1. Results</span>
The results show a very good model fit as there are only 4 test images incorrectly predicted by the model. The metric we should focus here is actually the recall metric. Recall measures the ratio of true positive results over the actual positives. This is the most important in our model because as we have mentioned, our primary goal is to catch the false negatives during a medical examination. Minizing Type 2 errors (false negatives) in humans is the primary focus of this model, so there should be as little image falling to the left side of the diagnonal as possible. Our model does a good job for now because it only has one Neurocytoma image falsely labeled as Ganglioglimoma. False postiive rates are less important as a little bit of caution never harmed anyone!
</span>

<img width="400" src="public/CM.PNG" alt="Confusion matrix"><img width="400" src="public/Recall_F1.PNG" alt="Confusion matrix">

## <div id="symptoms">5. Symptom Checker</span>
PLANNED: a model that estimates how likely a brain tumor is from a list of symptoms.
</span>

## <div id="ct">6. CT Scan Classifier</span>
PLANNED: a model that reads CT scans the way the MRI model reads MRI scans.
</span>

## <div id="data">7. Data</span>
The model was trained on the [Brain Tumor MRI Images 44 Classes](https://www.kaggle.com/datasets/fernando2rad/brain-tumor-mri-images-44c) dataset by Fernando Feltrin on Kaggle, shared under the [Community Data License Agreement - Sharing, Version 1.0](https://cdla.dev/sharing-1-0/).
